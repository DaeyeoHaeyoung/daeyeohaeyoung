package com.joeun.daeyeohaeyoung.domain.user.dto.request;

public record UserProfileCreateRequest(
    String email,
    String phoneNumber,
    String accountNo
) {
}
