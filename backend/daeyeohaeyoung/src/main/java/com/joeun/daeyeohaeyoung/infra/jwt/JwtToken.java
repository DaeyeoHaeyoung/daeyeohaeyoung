package com.joeun.daeyeohaeyoung.infra.jwt;

import lombok.Builder;

public record JwtToken(
        String accessToken,
        String refreshToken
) {
    @Builder
    public JwtToken {
    }
}
