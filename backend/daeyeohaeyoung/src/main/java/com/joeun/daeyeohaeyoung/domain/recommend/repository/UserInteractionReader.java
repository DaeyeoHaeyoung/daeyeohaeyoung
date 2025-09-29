package com.joeun.daeyeohaeyoung.domain.recommend.repository;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
@RequiredArgsConstructor
public class UserInteractionReader {

    private final StringRedisTemplate redis;

    /** 최근 상호작용 아이템 N개 (가능하면 ZSET, 없으면 SET fallback) */
    public List<Long> fetchRecentInteractedItemIds(long userId, int limit) {
        String zkey = "user:int:ts:%d".formatted(userId); // ZSET(최근순) 가정
        Set<String> z = redis.opsForZSet().reverseRange(zkey, 0, Math.max(0, limit - 1));
        if (z != null && !z.isEmpty()) {
            return z.stream().limit(limit).map(Long::valueOf).toList();
        }
        String skey = "user:int:%d".formatted(userId);     // SET fallback
        Set<String> s = redis.opsForSet().members(skey);
        if (s == null || s.isEmpty()) return List.of();
        return s.stream().limit(limit).map(Long::valueOf).toList();
    }

    /** 추천에서 제외할 아이템 (상호작용/소유/차단 등) */
    public Set<String> fetchExcludedItemIds(long userId) {
        Set<String> out = new HashSet<>();
        String skey = "user:int:%d".formatted(userId);
        Set<String> interacted = redis.opsForSet().members(skey);
        if (interacted != null) out.addAll(interacted);

        return out;
    }
}
