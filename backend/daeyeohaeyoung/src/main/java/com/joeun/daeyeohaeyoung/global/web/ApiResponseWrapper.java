package com.joeun.daeyeohaeyoung.global.web;

import com.joeun.daeyeohaeyoung.domain.user.dto.response.UserResponse;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.ValidEmailResponse;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

@Getter
@Schema(name = "ApiResponse", description = "공통 응답 포맷")
public class ApiResponseWrapper<T> {

    @Schema(description = "응답 코드", example = "SUCCESS")
    private String code;

    @Schema(description = "응답 메시지", example = "성공적으로 처리되었습니다.")
    private String message;

    @Schema(description = "응답 데이터")
    private T data;

    public ApiResponseWrapper(String code, String message, T data) {
        this.code = code;
        this.message = message;
        this.data = data;
    }

    // 샘플 Wrapper 클래스 - Swagger 문서 전용
    @Schema(name = "UserResponseWrapper")
    public static class UserResponseWrapper extends ApiResponseWrapper<UserResponse> {
        public UserResponseWrapper() {
            super("SUCCESS", "성공적으로 처리되었습니다.",
                    new UserResponse(1L, "홍길동", "hong@test.com", "img.png", "USER"));
        }
    }

    @Schema(name = "ValidEmailResponseWrapper")
    public static class ValidEmailResponseWrapper extends ApiResponseWrapper<ValidEmailResponse> {
        public ValidEmailResponseWrapper() {
            super("SUCCESS", "성공적으로 처리되었습니다.", new ValidEmailResponse(true));
        }
    }
}