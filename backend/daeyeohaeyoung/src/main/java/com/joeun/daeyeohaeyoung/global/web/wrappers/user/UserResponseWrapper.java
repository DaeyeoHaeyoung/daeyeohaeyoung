package com.joeun.daeyeohaeyoung.global.web.wrappers.user;

import com.joeun.daeyeohaeyoung.domain.user.dto.response.UserResponse;
import com.joeun.daeyeohaeyoung.global.web.ApiResponseWrapper;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(name = "UserResponseWrapper")
public class UserResponseWrapper extends ApiResponseWrapper<UserResponse> {
    public UserResponseWrapper() {
        super("SUCCESS", "성공적으로 처리되었습니다.",
                new UserResponse(1L, "홍길동", "example@example.com" ,"img.png", "010-1234-5678","USER"));
    }
}