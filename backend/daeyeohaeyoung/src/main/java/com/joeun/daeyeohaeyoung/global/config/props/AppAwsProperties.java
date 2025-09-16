package com.joeun.daeyeohaeyoung.global.config.props;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.aws")
public record AppAwsProperties(
        String region,
        Credentials credentials
) {
    public record Credentials(String accessKey, String secretKey) {}
}