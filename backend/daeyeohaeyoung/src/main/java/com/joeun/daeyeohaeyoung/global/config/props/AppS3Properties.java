package com.joeun.daeyeohaeyoung.global.config.props;


import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.s3")
public record AppS3Properties(
        String bucket,
        String defaultPrefix,
        Integer urlExpiresMinutes
) {
    public int resolvedExpiresMinutes() {
        return (urlExpiresMinutes == null || urlExpiresMinutes <= 0) ? 10 : urlExpiresMinutes;
    }
}