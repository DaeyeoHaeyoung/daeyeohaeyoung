package com.joeun.daeyeohaeyoung.global.web;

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

}