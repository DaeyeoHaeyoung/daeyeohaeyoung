package com.joeun.daeyeohaeyoung.domain.itemReturn.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

import java.io.Serializable;

public enum ReturnCode implements StatusCode {
    RETURN_CONFIRMED("QR-001", "반납에 성공했습니다.");

    private final String code;
    private final String message;

    ReturnCode(String code, String message) {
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
