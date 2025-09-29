package com.joeun.daeyeohaeyoung.domain.auth.repository;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Repository;

import java.time.Duration;

@Repository
@RequiredArgsConstructor
public class MailValidRepositoryImpl implements MailValidRepository {

    private final RedisTemplate<String, Object> redisTemplate;
    private static final String MAIL_VALID_KEY = "mail:valid:";

    @Override
    public void setMailValidation(String toMail, String text, Duration duration) {
        String key = MAIL_VALID_KEY + toMail;
        redisTemplate.opsForValue().set(key, text, duration);
    }

    @Override
    public String getMailValidation(String toMail) {
        String key = MAIL_VALID_KEY + toMail;
        return (String) redisTemplate.opsForValue().get(key);
    }
}
