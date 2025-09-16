package com.joeun.daeyeohaeyoung.domain.auth.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum AuthCode implements StatusCode {
    LOGIN_USER("AUTH-001", "로그인 되었습니다."),
    LOGOUT_USER("AUTH-002", "로그아웃 되었습니다."),
    SIGNUP_USER("AUTH-003", "회원가입이 완료되었습니다."),
    REFRESH_TOKEN("AUTH-004", "토큰이 재발급 되었습니다."),
    RESET_PASSWORD("AUTH-005", "비밀번호가 재설정 되었습니다."),
    CHECK_EMAIL("USER-006", "사용 가능한 이메일입니다."),
    CHECK_INVALID_EMAIL("USER-007", "이미 사용 중인 이메일입니다."),
    EMAIL_SENT("USER-008", "이메일이 발송되었습니다."),
    VALIDATE_CODE("USER-009", "인증 코드가 확인되었습니다."),
    INVALID_CODE("USER-010", "유효하지 않은 인증 코드입니다.");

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
