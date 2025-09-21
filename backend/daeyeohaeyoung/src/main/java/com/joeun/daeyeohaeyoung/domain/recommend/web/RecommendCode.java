package com.joeun.daeyeohaeyoung.domain.recommend.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum RecommendCode implements StatusCode {
    TEST_SUCCESS("RCT-000", "Test success");

    private final String code;
    private final String message;

    RecommendCode(String code, String message) {
        this.code = code;
        this.message = message;
    }

    @Override
    public String getCode() {
        return null;
    }

    @Override
    public String getMessage() {
        return null;
    }
}
