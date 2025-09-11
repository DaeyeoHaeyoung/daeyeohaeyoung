package com.joeun.daeyeohaeyoung.domain.user.dto.response;

import lombok.Builder;

public record UserResponse(
    Long id,
    String name,
    String email,
    String profileImage,
    String role
) {
    @Builder
    public UserResponse(Long id, String name, String email, String profileImage, String role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.profileImage = profileImage;
        this.role = role;
    }
}
