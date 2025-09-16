package com.joeun.daeyeohaeyoung.domain.auth.repository;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Repository;

import java.time.Duration;

@Repository
@RequiredArgsConstructor
public class BlackListRepository {
    private final RedisTemplate<String, Object> redisTemplate;
    private static final String BLACKLIST_KEY = "at:blacklist";

    public void addToBlackList(String accessToken, Duration ttl) {
        String key = BLACKLIST_KEY + ":" + accessToken;
        redisTemplate.opsForValue().set(key, true, ttl);
    }

    public boolean isBlackListed(String accessToken) {
        String key = BLACKLIST_KEY + ":" + accessToken;
        return redisTemplate.hasKey(key);
    }
}
