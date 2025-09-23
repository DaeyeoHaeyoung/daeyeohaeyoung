package com.joeun.daeyeohaeyoung.domain.qr.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum QrCode implements StatusCode {
    CREATE_RENTAL_QR("QR-001", "RENTAL QR이 생성되었습니다."),
    SCAN_RENTAL_QR("QR-002","RENTAL QR 스캔하였습니다."),
    CREATE_RETURN_QR("QR-003", "RETURN QR이 생성되었습니다."),
    SCAN_RETURN_QR("QR-004", "RETURN QR 스캔하였습니다."),
    RETURN_QR_ISSUED("QR-005","RETURN QR이 발급되었습니다.");

    private final String code;
    private final String message;

    QrCode(String code, String message) {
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
