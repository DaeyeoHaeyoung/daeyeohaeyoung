package com.joeun.daeyeohaeyoung.domain.rental.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum RentalErrCode implements StatusCode {
    QR_INVALID("RENTAL-ERR-QR1","유효하지 않은 QR 토큰입니다."),
    QR_EXPIRED("RENTAL-ERR-QR2","QR 토큰이 만료되었습니다."),
    QR_ALREADY_USED("RENTAL-ERR-QR3","이미 사용된 QR 토큰입니다."),
    ITEM_NOT_AVAILABLE("RENTAL-ERR-ITEM1","대여 가능한 상태가 아닙니다."),
    RENTAL_NOT_FOUND("RENTAL-ERR-RENT1","대여를 찾을 수 없습니다."),
    RENTAL_STATE_INVALID("RENTAL-ERR-RENT2","현재 상태에서 허용되지 않는 동작입니다."),
    SIGN_IMAGE_MISSING("RENTAL-ERR-SIGN1","서명 이미지 키가 누락되었습니다.");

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
