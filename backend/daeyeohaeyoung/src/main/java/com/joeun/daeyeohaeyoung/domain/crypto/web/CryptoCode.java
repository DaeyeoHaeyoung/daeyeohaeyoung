package com.joeun.daeyeohaeyoung.domain.crypto.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum CryptoCode implements StatusCode {

    // 사용자 공개키
    REGISTER_USER_KEY("CRYPTO-001", "사용자 공개키가 등록되었습니다."),
    REVOKE_USER_KEY("CRYPTO-002", "사용자 공개키가 폐기되었습니다."),

    // 서버 키
    REGISTER_SERVER_KEY("CRYPTO-003", "서버 서명키 메타가 등록되었습니다."),
    ROTATE_SERVER_KEY("CRYPTO-004", "서버 서명키가 회전되었습니다."),

    // 전자서명
    USER_SIGNATURE_VERIFIED("CRYPTO-005", "사용자 전자서명이 검증되었습니다."),
    SERVER_SIGNATURE_CREATED("CRYPTO-006", "서버 카운터서명이 생성되었습니다.");

    private final String code;
    private final String message;

    CryptoCode(String code, String message) {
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