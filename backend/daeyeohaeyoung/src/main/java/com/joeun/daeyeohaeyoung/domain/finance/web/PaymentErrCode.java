package com.joeun.daeyeohaeyoung.domain.finance.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum PaymentErrCode implements StatusCode {
    INSUFFICIENT_BALANCE("PAY-ERR-001", "잔액이 부족합니다"),
    BALANCE_INQUIRY_FAILED("PAY-ERR-002", "계좌 잔액 조회에 실패했습니다.");
    private final String code;
    private final String message;

    PaymentErrCode(String code, String message) {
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
