package com.joeun.daeyeohaeyoung.domain.crypto.sign;


import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Data
@Component
@ConfigurationProperties(prefix = "signing")
public class SigningProperties {
    private String provider;   // keystore
    private String keyId;
    private String algorithm;  // "RSA-PSS-2048/SHA-256"

    private Keystore keystore = new Keystore();

    @Data
    public static class Keystore {
        private String path;       // file:/... 또는 classpath:
        private String password;
        private String keyAlias;
        private String keyPassword;
    }
}
