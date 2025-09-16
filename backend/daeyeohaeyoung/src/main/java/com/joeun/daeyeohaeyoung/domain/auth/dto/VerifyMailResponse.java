package com.joeun.daeyeohaeyoung.domain.auth.dto;

import lombok.Builder;

public record VerifyMailResponse(
        boolean isVerified
) {
    @Builder
    public VerifyMailResponse(boolean isVerified) {
        this.isVerified = isVerified;
    }
}
