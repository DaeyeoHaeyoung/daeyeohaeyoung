package com.joeun.daeyeohaeyoung.domain.rental.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum RentalCode implements StatusCode {
    PICKUP_SCANNED("RENTAL-001","대여 QR이 확인되어 PENDING_SIGN가 생성되었습니다."),
    SIGNED_ACTIVATED("RENTAL-002","전자서명이 접수되어 대여가 활성화되었습니다.");

    private final String code;
    private final String message;

    RentalCode(String code, String message) {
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