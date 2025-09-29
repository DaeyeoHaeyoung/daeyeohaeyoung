package com.joeun.daeyeohaeyoung.domain.user.repository;

import com.joeun.daeyeohaeyoung.domain.user.dto.RegistUserTempDto;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Repository;

import java.time.Duration;

@Repository
@RequiredArgsConstructor
public class UserTempRedisRepository {

    private final RedisTemplate<String, Object> redisTemplate;
    private static final String PREFIX = "user:temp:";

    public void save(String key, RegistUserTempDto value) {
        redisTemplate.opsForValue().set(PREFIX + key, value, Duration.ofMinutes(1));
    }

    public RegistUserTempDto findByKey(String key) {
        return (RegistUserTempDto) redisTemplate.opsForValue().get(PREFIX + key);
    }
}
