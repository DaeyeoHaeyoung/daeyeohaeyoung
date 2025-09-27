package com.joeun.daeyeohaeyoung.domain.recommend.repository;

import co.elastic.clients.elasticsearch.ElasticsearchClient;
import co.elastic.clients.elasticsearch.core.BulkRequest;
import co.elastic.clients.elasticsearch.core.BulkResponse;
import co.elastic.clients.elasticsearch.core.GetResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.joeun.daeyeohaeyoung.domain.recommend.util.VectorIO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisCallback;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Repository;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

@Slf4j
@RequiredArgsConstructor
public class RedisEsVectorStore implements VectorStore {

    private static final String USER_VEC   = "user:vec:%d";     // Value: byte[] (float32 LE)
    private static final String ITEM_VEC_H = "item:vec:%d";     // Hash: field="0..dim-1" -> string float
    private static final String USER_INT   = "user:int:%d";     // Set of itemId
    private static final String POP_ZSET   = "pop:items";       // ZSET popularity
    private static final String ITEM_DIRTY = "item:dirty";      // Set of dirty itemIds

    private final int dim; // e.g., 64

    private final RedisTemplate<String, byte[]> bytesRedis; // for user vectors (blob)
    private final StringRedisTemplate strRedis;             // for item vectors (HASH) & keys
    private final ElasticsearchClient esClient;             // ES Java API client
    private final String itemIndex;                         // e.g., "items"

    // --------- User vectors (blob; 덮어쓰기) ----------
    @Override
    public float[] getUserVector(long userId, int dim) {
        byte[] raw = bytesRedis.opsForValue().get(keyUserVec(userId));
        if (raw == null || raw.length != dim * Float.BYTES) return null;

        float[] v = VectorIO.fromBytes(raw, dim);
        if (isZeroVector(v)) return null;   // ★ 0벡터면 “없음” 처리
        return v;
    }

    @Override
    public void setUserVector(long userId, float[] vec) {
        if (vec == null || isZeroVector(vec)) {
            // ★ 0벡터는 저장하지 않음(기존 값 삭제)
            bytesRedis.delete(keyUserVec(userId));
            return;
        }
        bytesRedis.opsForValue().set(keyUserVec(userId), VectorIO.toBytes(vec));
    }

    private static boolean isZeroVector(float[] v) {
        double n = 0; for (float x : v) n += x * x;
        return n < 1e-12;
    }

    // --------- Item vectors (HASH; 원자적 증가) ----------
    @Override
    public float[] getItemVector(long itemId, int dim) {
        // 1) Redis HASH에서 최신값 읽기
        float[] fromHash = readItemVectorFromHash(itemId);
        if (fromHash != null) return fromHash;

        // 2) 없으면 ES에서 로드 → HASH에 채워넣고 반환
        try {
            GetResponse<JsonNode> g = esClient.get(b -> b.index(itemIndex).id(String.valueOf(itemId)), JsonNode.class);
            if (g.found()) {
                JsonNode v = g.source().get("vector");
                if (v != null && v.isArray()) {
                    float[] vec = new float[dim];
                    for (int i = 0; i < dim && i < v.size(); i++) vec[i] = (float) v.get(i).asDouble();
                    putItemVectorHash(itemId, vec);
                    return vec;
                }
            }
        } catch (Exception e) {
            log.warn("ES get failed for item {}", itemId, e);
        }
        return null;
    }

    /** 온라인 미세학습: 아이템 벡터에 delta를 가산 (경합 안전) */
    @Override
    public void applyItemDelta(long itemId, float[] delta) {
        final String key = keyItemVecHash(itemId);
        strRedis.executePipelined((RedisCallback<Object>) connection -> {
            byte[] k = key.getBytes(StandardCharsets.UTF_8);
            for (int d = 0; d < dim; d++) {
                float dv = delta[d];
                if (dv != 0f) {
                    // double 오버로드 사용
                    connection.hIncrBy(k,
                            String.valueOf(d).getBytes(StandardCharsets.UTF_8),
                            (double) dv);
                }
            }
            return null;
        });
        strRedis.opsForSet().add(ITEM_DIRTY, String.valueOf(itemId));
    }

    // --------- Neg-sampling & interactions ----------
    @Override
    public long sampleNegativeItem(long userId) {
        Long zcard = strRedis.opsForZSet().size(POP_ZSET);
        if (zcard == null || zcard == 0) return ThreadLocalRandom.current().nextLong(1, 1_000_000);
        long idx = ThreadLocalRandom.current().nextLong(zcard);
        Set<String> one = strRedis.opsForZSet().range(POP_ZSET, idx, idx);
        if (one == null || one.isEmpty()) return ThreadLocalRandom.current().nextLong(1, 1_000_000);
        return Long.parseLong(one.iterator().next());
    }

    @Override
    public boolean userHasInteracted(long userId, long itemId) {
        Boolean exists = strRedis.opsForSet().isMember(keyUserInt(userId), String.valueOf(itemId));
        return Boolean.TRUE.equals(exists);
    }

    // --------- Flush to ES (배치 작업으로 주기 실행) ----------
    public void flushDirtyToEs(int batchSize) {
        List<String> ids = spopN(ITEM_DIRTY, batchSize);
        if (ids.isEmpty()) return;

        try {
            BulkRequest.Builder bulk = new BulkRequest.Builder();
            for (String idStr : ids) {
                long itemId = Long.parseLong(idStr);
                float[] vec = readItemVectorFromHash(itemId);
                if (vec == null) continue;

                Map<String, Object> doc = new HashMap<>();
                doc.put("item_id", idStr);
                doc.put("vector", toList(vec));
                doc.put("updated_at", Instant.now().toString());

                bulk.operations(op -> op.update(u -> u
                        .index(itemIndex)
                        .id(idStr)
                        .action(a -> a.doc(doc).docAsUpsert(true))));
            }
            BulkRequest req = bulk.build();
            if (req.operations().isEmpty()) return;

            BulkResponse resp = esClient.bulk(bulk.build());
            if (resp.errors()) {
                List<String> failed = new ArrayList<>();
                resp.items().forEach(it -> {
                    if (it.error() != null) {
                        failed.add(it.id());
                        log.warn("ES bulk fail id={}, reason={}", it.id(), it.error().reason());
                    }
                });
                if (!failed.isEmpty()) {
                    strRedis.opsForSet().add(ITEM_DIRTY, failed.toArray(String[]::new));
                }
            }
        } catch (Exception e) {
            // 전체 실패 복구
            strRedis.opsForSet().add(ITEM_DIRTY, ids.toArray(String[]::new));
            log.warn("ES bulk exception; restored {} ids to dirty set", ids.size(), e);
        }
    }

    // --------- helpers ----------
    private float[] readItemVectorFromHash(long itemId) {
        String key = keyItemVecHash(itemId);
        Map<Object, Object> m = strRedis.opsForHash().entries(key);
        if (m == null || m.isEmpty()) return null;
        float[] v = new float[dim];
        for (int d = 0; d < dim; d++) {
            Object val = m.get(String.valueOf(d));
            v[d] = (val == null) ? 0f : Float.parseFloat(val.toString());
        }
        return v;
    }

    private void putItemVectorHash(long itemId, float[] vec) {
        String key = keyItemVecHash(itemId);
        Map<String, String> map = new HashMap<>(vec.length);
        for (int k = 0; k < vec.length; k++) map.put(String.valueOf(k), Float.toString(vec[k]));
        strRedis.opsForHash().putAll(key, map);
    }

    private static List<Double> toList(float[] v) {
        List<Double> out = new ArrayList<>(v.length);
        for (float x : v) out.add((double) x);
        return out;
    }

    private List<String> spopN(String key, int n) {
        List<String> res = new ArrayList<>(n);
        for (int i = 0; i < n; i++) {
            String v = strRedis.opsForSet().pop(key);
            if (v == null) break;
            res.add(v);
        }
        return res;
    }

    private static String keyUserVec(long u) { return String.format(USER_VEC, u); }
    private static String keyUserInt(long u) { return String.format(USER_INT, u); }
    private static String keyItemVecHash(long i) { return String.format(ITEM_VEC_H, i); }
}