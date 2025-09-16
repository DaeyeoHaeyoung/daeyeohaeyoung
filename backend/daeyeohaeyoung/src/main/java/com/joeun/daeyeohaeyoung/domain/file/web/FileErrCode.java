package com.joeun.daeyeohaeyoung.domain.file.web;


import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum FileErrCode implements StatusCode {
    INVALID_REQUEST("FILE-ERR-400", "요청 파라미터가 유효하지 않습니다."),
    UNSUPPORTED_CONTENT_TYPE("FILE-ERR-415", "지원하지 않는 Content-Type 입니다."),
    FILE_TOO_LARGE("FILE-ERR-413", "파일이 허용 최대 크기를 초과했습니다."),
    BUCKET_NOT_CONFIGURED("FILE-ERR-500", "S3 버킷 설정이 누락되었습니다."),
    PRESIGN_GENERATION_FAILED("FILE-ERR-501", "Presigned URL 발급에 실패했습니다."),
    S3_KEY_NOT_FOUND("FILE-ERR-404", "요청한 객체 키를 찾을 수 없습니다."),
    S3_ACCESS_DENIED("FILE-ERR-403", "S3 접근이 거부되었습니다."),
    SIGNATURE_MISMATCH("FILE-ERR-403-SIG", "서명이 일치하지 않습니다(헤더/메서드/만료 확인 필요)."),
    URL_EXPIRED("FILE-ERR-410", "Presigned URL이 만료되었습니다."),
    S3_COMMUNICATION_ERROR("FILE-ERR-502", "S3 통신 중 오류가 발생했습니다."),
    INTERNAL_ERROR("FILE-ERR-500", "파일 처리 중 알 수 없는 오류가 발생했습니다.");

    private final String code;
    private final String message;

    FileErrCode(String code, String message) {
        this.code = code;
        this.message = message;
    }
    @Override public String getCode() { return code; }
    @Override public String getMessage() { return message; }
}