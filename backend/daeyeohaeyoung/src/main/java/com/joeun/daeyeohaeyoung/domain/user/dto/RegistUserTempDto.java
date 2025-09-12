package com.joeun.daeyeohaeyoung.domain.user.dto;

import com.joeun.daeyeohaeyoung.domain.auth.entity.OAuthProvider;
import lombok.Builder;

public record RegistUserTempDto(
        String sub,
        OAuthProvider provider,
        String name,
        String profileImage
) {
    @Builder
    public RegistUserTempDto {
    }
}
