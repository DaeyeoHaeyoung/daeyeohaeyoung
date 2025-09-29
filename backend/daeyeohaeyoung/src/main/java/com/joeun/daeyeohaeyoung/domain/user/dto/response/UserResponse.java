package com.joeun.daeyeohaeyoung.domain.user.dto.response;

import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import lombok.Builder;

public record UserResponse(
    Long id,
    String name,
    String email,
    String profileImage,
    String phoneNumber,
    String role
) {
    @Builder
    public UserResponse(Long id, String name, String email, String profileImage, String phoneNumber, String role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.profileImage = profileImage;
        this.phoneNumber = phoneNumber;
        this.role = role;
    }

    public static UserResponse from(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .profileImage(user.getProfileImage())
                .phoneNumber(user.getPhoneNumber())
                .role(user.getRole().name())
                .build();
    }
}
