package com.joeun.daeyeohaeyoung.domain.finance.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum PaymentErrCode implements StatusCode {
    INSUFFICIENT_BALANCE("PAY-ERR-001", "잔액이 부족합니다"),
    BALANCE_INQUIRY_FAILED("PAY-ERR-002", "계좌 잔액 조회에 실패했습니다."),

    HOLD_FAILED("PAY-003", "결제 금액 홀드에 실패했습니다."),
    HOLD_TIMEOUT("PAY-004", "결제 시스템 응답 지연으로 홀드에 실패했습니다."), // 필요 시 사용
    HOLD_DUPLICATE("PAY-005", "이미 처리된 홀드 요청입니다."),              // 필요 시 사용
    HOLD_PROVIDER_ERROR("PAY-006", "결제 프로바이더 오류가 발생했습니다."),
    INVALID_HOLD_AMOUNT("PAY-007", "홀드 금액이 유효하지 않습니다."),
    HOLD_PENDING("PAY-008", "결제 홀드가 처리 중입니다. 잠시 후 다시 시도해주세요."); // ← PENDING 대응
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
