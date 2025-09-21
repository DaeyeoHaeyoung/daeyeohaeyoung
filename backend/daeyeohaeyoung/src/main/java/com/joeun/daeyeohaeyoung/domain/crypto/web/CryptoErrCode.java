package com.joeun.daeyeohaeyoung.domain.crypto.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum CryptoErrCode implements StatusCode {

    // 사용자 키 관련
    USER_KEY_NOT_FOUND("CRYPTO-ERR-001", "등록된 사용자 공개키를 찾을 수 없습니다."),
    USER_KEY_REVOKED("CRYPTO-ERR-002", "폐기된 사용자 키입니다."),
    USER_KEY_MISMATCH("CRYPTO-ERR-003", "서명에 사용된 키와 등록된 키가 일치하지 않습니다."),

    // 서버 키 관련
    SERVER_KEY_NOT_FOUND("CRYPTO-ERR-004", "서버 서명키를 찾을 수 없습니다."),
    SERVER_KEY_RETIRED("CRYPTO-ERR-005", "퇴역된 서버 서명키입니다."),

    // 전자서명 관련
    INVALID_SIGNATURE("CRYPTO-ERR-006", "전자서명 검증에 실패했습니다."),
    INVALID_PAYLOAD_HASH("CRYPTO-ERR-007", "Payload 해시가 유효하지 않습니다."),
    CHALLENGE_EXPIRED("CRYPTO-ERR-008", "서명 Challenge가 만료되었습니다."),
    CHALLENGE_REUSED("CRYPTO-ERR-009", "이미 사용된 Challenge입니다."),
    SIGNATURE_NOT_FOUND("CRYPTO-ERR-010", "해당 대여에 대한 서명 정보를 찾을 수 없습니다.");

    private final String code;
    private final String message;

    CryptoErrCode(String code, String message) {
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