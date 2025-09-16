package com.joeun.daeyeohaeyoung.domain.auth.entity;

public enum OAuthProvider {
    KAKAO("kakao"),
    NAVER("naver"),
    GOOGLE("google");

    private final String provider;

    OAuthProvider(String provider) {
        this.provider = provider;
    }

    public String getProvider() {
        return provider;
    }
    public static OAuthProvider from(String provider) {
        for (OAuthProvider p : values()) {
            if (p.getProvider().equalsIgnoreCase(provider)) {
                return p;
            }
        }
        throw new IllegalArgumentException("No enum const OAuthProvider found for " + provider);
    }
}
