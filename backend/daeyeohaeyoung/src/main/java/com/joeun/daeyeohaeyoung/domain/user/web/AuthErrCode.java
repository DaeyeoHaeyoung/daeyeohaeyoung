package com.joeun.daeyeohaeyoung.domain.user.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum AuthErrCode implements StatusCode {
    INVALID_CREDENTIALS("AUTH-ERR-001", "잘못된 인증 정보입니다."),
    TOKEN_EXPIRED("AUTH-ERR-002", "토큰이 만료되었습니다."),
    UNAUTHORIZED_ACCESS("AUTH-ERR-003", "권한이 없는 접근입니다.");

    private final String code;
    private final String message;

    AuthErrCode(String code, String message) {
        this.code = code;
        this.message = message;
    }

    @Override
    public String getCode() {
        return code;
    }

    @Override
    public String getMessage() {
        return message;
    }
}
