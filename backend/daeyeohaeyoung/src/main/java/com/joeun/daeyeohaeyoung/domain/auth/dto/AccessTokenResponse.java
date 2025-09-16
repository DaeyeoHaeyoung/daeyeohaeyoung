package com.joeun.daeyeohaeyoung.domain.auth.dto;

import lombok.Builder;

public record AccessTokenResponse(
    String accessToken
) {
    @Builder
    public AccessTokenResponse {
    }
}
