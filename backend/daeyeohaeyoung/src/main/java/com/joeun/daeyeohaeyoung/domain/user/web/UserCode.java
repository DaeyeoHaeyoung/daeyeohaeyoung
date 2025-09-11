package com.joeun.daeyeohaeyoung.domain.user.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum UserCode implements StatusCode {
    CREATE_USER("USER-001", "회원가입이 완료되었습니다."),
    GET_USER("USER-002", "회원 정보가 조회되었습니다."),
    GET_USERS("USER-003", "회원 목록이 조회되었습니다."),
    UPDATE_PROFILE("USER-004", "프로필이 수정되었습니다."),
    DELETE_USER("USER-005", "회원탈퇴가 완료되었습니다."),
    CHECK_EMAIL("USER-006", "사용 가능한 이메일입니다."),
    EMAIL_SENT("USER-007", "이메일이 발송되었습니다."),
    VALIDATE_CODE("USER-008", "인증 코드가 확인되었습니다.");

    private final String code;
    private final String message;

    UserCode(String code, String message) {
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
