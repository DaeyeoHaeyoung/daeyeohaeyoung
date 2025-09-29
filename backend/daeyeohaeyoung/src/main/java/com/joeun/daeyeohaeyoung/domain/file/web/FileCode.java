package com.joeun.daeyeohaeyoung.domain.file.web;


import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum FileCode implements StatusCode {
    PRESIGN_UPLOAD_ISSUED("FILE-001", "업로드 Presigned URL이 발급되었습니다."),
    PHOTO_URL_ISSUED("FILE-002", "이미지 보기 URL이 발급되었습니다.");

    private final String code;
    private final String message;

    FileCode(String code, String message) {
        this.code = code;
        this.message = message;
    }
    @Override public String getCode() { return code; }
    @Override public String getMessage() { return message; }
}