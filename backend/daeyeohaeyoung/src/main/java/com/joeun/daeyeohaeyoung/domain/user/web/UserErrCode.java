package com.joeun.daeyeohaeyoung.domain.user.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum UserErrCode implements StatusCode {
    DUPLICATE_EMAIL("USER-ERR-001", "이미 사용 중인 이메일입니다."),
    USER_NOT_FOUND("USER-ERR-002", "사용자를 찾을 수 없습니다."),
    INVALID_EMAIL_FORMAT("USER-ERR-003", "유효하지 않은 이메일 형식입니다."),
    TEMP_TOKEN_MISSING("USER-ERR-004", "임시 토큰이 존재하지 않습니다.");

    private final String code;
    private final String message;

    UserErrCode(String code, String message) {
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
