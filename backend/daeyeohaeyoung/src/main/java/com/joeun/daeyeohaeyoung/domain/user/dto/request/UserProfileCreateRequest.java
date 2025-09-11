package com.joeun.daeyeohaeyoung.domain.user.dto.request;

public record UserProfileCreateRequest(
    String name,
    String email,
    String profileImage,
    String phoneNumber
) {
}
