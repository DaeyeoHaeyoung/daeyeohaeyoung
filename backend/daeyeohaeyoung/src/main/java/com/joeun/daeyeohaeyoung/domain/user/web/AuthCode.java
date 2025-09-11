package com.joeun.daeyeohaeyoung.domain.user.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum AuthCode implements StatusCode {
    LOGIN_USER("AUTH-001", "로그인 되었습니다."),
    LOGOUT_USER("AUTH-002", "로그아웃 되었습니다."),
    SIGNUP_USER("AUTH-003", "회원가입이 완료되었습니다."),
    REFRESH_TOKEN("AUTH-004", "토큰이 재발급 되었습니다."),
    RESET_PASSWORD("AUTH-005", "비밀번호가 재설정 되었습니다.");

    private final String code;
    private final String message;

    AuthCode(String code, String message) {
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
