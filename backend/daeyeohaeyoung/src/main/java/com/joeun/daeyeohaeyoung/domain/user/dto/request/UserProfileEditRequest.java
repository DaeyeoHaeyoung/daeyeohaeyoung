package com.joeun.daeyeohaeyoung.domain.user.dto.request;

public record UserProfileEditRequest(
    String name,
    String profileImage
) {
}
