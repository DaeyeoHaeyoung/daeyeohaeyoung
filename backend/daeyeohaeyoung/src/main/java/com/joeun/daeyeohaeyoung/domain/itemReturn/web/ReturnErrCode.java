package com.joeun.daeyeohaeyoung.domain.itemReturn.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum ReturnErrCode implements StatusCode {

    // QR 관련
    QR_INVALID("RETURN-ERR-QR1", "유효하지 않은 QR 토큰입니다."),
    QR_EXPIRED("RETURN-ERR-QR2", "QR 토큰이 만료되었습니다."),
    QR_ALREADY_USED("RETURN-ERR-QR3", "이미 사용된 QR 토큰입니다."),

    // 권한/상태
    PERMISSION_DENIED("RETURN-ERR-AUTH1", "권한이 없습니다."),
    RENTAL_STATE_INVALID("RETURN-ERR-RENT2", "현재 상태에서 허용되지 않는 동작입니다."),

    // 조회 실패
    RENTAL_NOT_FOUND("RETURN-ERR-RENT1", "대여를 찾을 수 없습니다."),
    RETURN_NOT_FOUND("RETURN-ERR-RET1", "반납 기록을 찾을 수 없습니다."),
    ITEM_NOT_FOUND("RETURN-ERR-ITEM1", "아이템을 찾을 수 없습니다."),

    // 중복 처리
    RETURN_ALREADY_EXISTS("RETURN-ERR-RET2", "해당 대여는 이미 반납 처리되었습니다."),

    RELIABILITY_UPDATE_FAILED("RETURN-ERR-RLB1", "신뢰도/지표 업데이트에 실패했습니다.");

    private final String code;
    private final String message;

    ReturnErrCode(String code, String message) {
        this.code = code;
        this.message = message;
    }

    @Override public String getCode() { return code; }
    @Override public String getMessage() { return message; }
}
