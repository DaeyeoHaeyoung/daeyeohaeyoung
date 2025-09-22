package com.joeun.daeyeohaeyoung.domain.rental.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum RentalCode implements StatusCode {
    DRAFT_CREATED("RENTAL-001","판매자 초안이 제출되어 PENDING_SIGN 상태가 생성되었습니다."),
    SIGNED_ACTIVATED("RENTAL-002","전자서명이 접수되어 대여가 활성화되었습니다."),
    GET_JSON_SNAPSHOT("RENTAL-003", "계약 스냅샷이 조회되었습니다."),
    SELLER_LIST("RENTAL-LIST-SELLER-200","판매자 이력 목록을 불러왔습니다."),
    RENTER_LIST("RENTAL-LIST-RENTER-200","대여자 이력 목록을 불러왔습니다.");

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