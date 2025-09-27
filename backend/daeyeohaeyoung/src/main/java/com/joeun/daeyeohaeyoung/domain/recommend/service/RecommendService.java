package com.joeun.daeyeohaeyoung.domain.recommend.service;

import co.elastic.clients.elasticsearch.ElasticsearchClient;
import com.joeun.daeyeohaeyoung.domain.recommend.config.RecommendProperties;
import com.joeun.daeyeohaeyoung.domain.recommend.dto.UserActionDto;
import com.joeun.daeyeohaeyoung.domain.recommend.repository.RedisEsVectorStore;
import com.joeun.daeyeohaeyoung.domain.recommend.repository.UserInteractionReader;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class RecommendService {

    private final ApplicationEventPublisher publisher;

    private final ElasticsearchClient es;
    private final RedisEsVectorStore vecStore;
    private final RecommendProperties props;
    private final UserInteractionReader interactionReader;

    public List<Long> recommendForUser(long userId, int limit) throws IOException {
        int dim = props.getVectorDim();

        // 1) 유저 벡터 시도
        float[] q = vecStore.getUserVector(userId, dim);

        // 2) 없으면 최근 상호작용 기반 임시 생성 (예: 최근 20개)
        if (q == null) {
            List<Long> recentItemIds = interactionReader.fetchRecentInteractedItemIds(userId, 20);
            q = averageItemVectors(recentItemIds, dim);
        }

        // 3) 그래도 없으면 인기 기반/랜덤/제로
        if (q == null) {
            q = coldstartVector(dim); // 인기 Top-N 평균 or 안정적 랜덤 or 제로
        }

        l2normalizeInPlace(q); // 코사인 쓰면 정규화 권장

        // 제외 목록(이미 본/소유/차단 등)
        Set<String> excludeIds = interactionReader.fetchExcludedItemIds(userId);

        // 4) ES kNN 검색
        String index = props.getEs().getItemIndex();

        // Java 클라이언트에서 knn 쿼리: (버전에 따라 API가 조금 다름)
        var qv = new ArrayList<Float>(dim);
        for (float x : q) qv.add(x);

        var search = es.search(s -> s
                        .index(index)
                        .size(200) // 1차 후보 넉넉히
                        .knn(k -> k
                                .field("vector")
                                .queryVector(qv)
                                .k(200)
                                .numCandidates(1000)
                        )
                        .query(qb -> qb.bool(b -> {
                            // 최신 필터(선택)
                            b.must(m -> m.range(r -> r.field("updated_at").gte(co.elastic.clients.json.JsonData.of("now-180d"))));
                            // 제외
                            if (!excludeIds.isEmpty()) {
                                b.mustNot(mn -> mn.terms(t -> t.field("item_id")
                                        .terms(tv -> tv.value(excludeIds.stream().map(co.elastic.clients.elasticsearch._types.FieldValue::of).toList()))));
                            }
                            return b;
                        })),
                Map.class);

        // 5) 2단계 재랭킹 (인기/신선도 등 가산)
        double A = 1.0, B = 0.0, G = 0.0; // 우선 유사도만
        long now = System.currentTimeMillis();

        record Scored(long id, double score) {}
        List<Scored> rescored = new ArrayList<>();
        search.hits().hits().forEach(h -> {
            long itemId = Long.parseLong(h.id());
            double sim = h.score() == null ? 0.0 : h.score(); // ES knn score
            // 필요하면 인기/신선도 가산
            // double pop = redisPopScore(itemId);
            // long ts = parseUpdatedAt(h.source());
            // double recency = Math.exp(-lambda * ageHours(now, ts));
            double finalScore = A*sim /* + B*pop + G*recency */;
            rescored.add(new Scored(itemId, finalScore));
        });

        return rescored.stream()
                .sorted((x,y) -> Double.compare(y.score, x.score))
                .limit(limit)
                .map(s -> s.id)
                .toList();
    }

    private float[] averageItemVectors(List<Long> itemIds, int dim) {
        if (itemIds == null || itemIds.isEmpty()) return null;
        float[] acc = new float[dim];
        int cnt = 0;
        for (long id : itemIds) {
            float[] v = vecStore.getItemVector(id, dim);
            if (v == null) continue;
            for (int i=0;i<dim;i++) acc[i]+=v[i];
            cnt++;
        }
        if (cnt == 0) return null;
        for (int i=0;i<dim;i++) acc[i]/=cnt;
        l2normalizeInPlace(acc);
        return acc;
    }

    private static void l2normalizeInPlace(float[] v){
        double n=0; for(float x:v) n+=x*x;
        n=Math.sqrt(Math.max(n,1e-12));
        for(int i=0;i<v.length;i++) v[i]/=(float)n;
    }

    private float[] coldstartVector(int dim){
        // 작은 가우시안 난수 → 정규화
        var r = new java.util.Random(42);
        float[] v = new float[dim];
        for (int i = 0; i < dim; i++) v[i] = (float)(r.nextGaussian() * 0.01);
        l2normalizeInPlace(v);
        return v;
    }

    public void sendUserActionEvent(UserActionDto userActionDto) {
        UserActionEvent event = UserActionEvent.builder()
                .actionType(userActionDto.actionType())
                .actionValue(userActionDto.actionValue())
                .itemId(userActionDto.itemId())
                .userId(userActionDto.userId())
                .build();

        publisher.publishEvent(event);
    }
}
