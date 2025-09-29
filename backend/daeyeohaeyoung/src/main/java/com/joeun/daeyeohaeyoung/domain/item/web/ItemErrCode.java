package com.joeun.daeyeohaeyoung.domain.item.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum ItemErrCode implements StatusCode {
    ITEM_NOT_FOUND("ITEM-ERR-001", "아이템을 찾을 수 없습니다."),
    USER_NOT_FOUND("ITEM-ERR-002", "사용자를 찾을 수 없습니다."),
    NOT_ITEM_OWNER("ITEM-ERR-003", "아이템 소유자가 아닙니다."),
    INVALID_ITEM_STATUS("ITEM-ERR-004", "현재 상태에서 허용되지 않는 요청입니다."),
    INVALID_RENTAL_AMOUNT("ITEM-ERR-005", "대여 금액이 유효하지 않습니다."),
    INVALID_DAMAGE_COMP_AMOUNT("ITEM-ERR-006", "파손 보상액이 유효하지 않습니다."),
    INVALID_LATE_FEE("ITEM-ERR-007", "연체료가 유효하지 않습니다."),
    ITEM_OWNER_NOT_FOUND("ITEM-ERR-008", "아이템 소유자를 찾을 수 없습니다.");

    private final String code;
    private final String message;


    ItemErrCode(String code, String message) {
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
