package com.joeun.daeyeohaeyoung.global.web;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Getter;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

public class ApiResponse<T> extends ResponseEntity<ApiResponse.ResponseBody<T>> {

    @Getter
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class ResponseBody<T> {
        private String code;
        private String message;
        private T data;

        public ResponseBody(StatusCode code, T data) {
            this.code = code.getCode();
            this.message = code.getMessage();
            this.data = data;
        }
    }

    public ApiResponse(StatusCode code, T data, HttpStatus status) {
        super(new ResponseBody<>(code, data), status);
    }

    public ApiResponse(StatusCode code, T data, HttpStatus status, HttpHeaders headers) {
        super(new ResponseBody<>(code, data), headers, status);
    }

    public static <T> ApiResponse<T> ok(StatusCode code, T data) {
        return new ApiResponse<>(code, data, HttpStatus.OK);
    }

    public static <T> ApiResponse<T> ok(StatusCode code) {
        return new ApiResponse<>(code, null, HttpStatus.OK);
    }

    public static <T> ApiResponse<T> ok(StatusCode code, HttpHeaders headers) {
        return new ApiResponse<>(code, null, HttpStatus.OK, headers);
    }

    public static <T> ApiResponse<T> error(StatusCode code, HttpStatus status) {
        return new ApiResponse<>(code, null, status);
    }

    public static <T> ApiResponse<T> error(StatusCode code, HttpStatus status, HttpHeaders headers) {
        return new ApiResponse<>(code, null, status, headers);
    }
}

