package com.joeun.daeyeohaeyoung.domain.rental.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum RentalErrCode implements StatusCode {
    // QR 관련
    QR_INVALID("RENTAL-ERR-QR1", "유효하지 않은 QR 토큰입니다."),
    QR_EXPIRED("RENTAL-ERR-QR2", "QR 토큰이 만료되었습니다."),
    QR_ALREADY_USED("RENTAL-ERR-QR3", "이미 사용된 QR 토큰입니다."),

    // 아이템/대여 관련
    ITEM_NOT_AVAILABLE("RENTAL-ERR-ITEM1", "대여 가능한 상태가 아닙니다."),
    RENTAL_NOT_FOUND("RENTAL-ERR-RENT1", "대여를 찾을 수 없습니다."),
    RENTAL_STATE_INVALID("RENTAL-ERR-RENT2", "현재 상태에서 허용되지 않는 동작입니다."),
    RENTAL_NOT_FOUND_ACTIVE_FOR_ITEM("RENTAL-ERR-RENT3", "해당 아이템에 활성화된 대여가 없습니다."),

    // 서명 관련
    SIGN_IMAGE_MISSING("RENTAL-ERR-SIGN1", "서명 이미지 키가 누락되었습니다."),
    SIGNATURE_REQUIRED("RENTAL-ERR-SIGN2", "전자서명 값이 누락되었습니다."),
    PAYLOAD_HASH_MISMATCH("RENTAL-ERR-SIGN3", "계약 해시 값이 불일치합니다."),
    USER_SIGNATURE_INVALID("RENTAL-ERR-SIGN4", "사용자 전자서명이 유효하지 않습니다."),
    SERVER_SIGNATURE_FAILED("RENTAL-ERR-SIGN5", "서버 서명 생성에 실패했습니다.");

    private final String code;
    private final String message;

    RentalErrCode(String code, String message) {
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
