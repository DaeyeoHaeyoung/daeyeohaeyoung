package com.joeun.daeyeohaeyoung.domain.qr.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum QrErrCode implements StatusCode {

    QR_NOT_FOUND("QR-ERR-001", "QR 토큰을 찾을 수 없습니다."),
    QR_EXPIRED("QR-ERR-002", "만료된 QR 코드입니다."),
    QR_ALREADY_CONSUMED("QR-ERR-003", "이미 사용된 QR 코드입니다."),
    INVALID_QR_ACT("QR-ERR-004", "잘못된 QR 동작 유형입니다."),
    ITEM_NOT_MATCH("QR-ERR-005", "QR 코드의 아이템 정보가 일치하지 않습니다."),
    PERMISSION_DENIED("QR-ERR-006", "QR 코드를 발급하거나 사용할 권한이 없습니다."),
    INVALID_SIGNATURE("QR-ERR-007", "전자서명이 유효하지 않습니다.");


    private final String code;
    private final String message;


    QrErrCode(String code, String message) {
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
