package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum ChatMessageCode implements StatusCode {
    SEND_MESSAGE("CHAT-001", "메시지가 전송되었습니다."),
    DELETE_MESSAGE("CHAT-002", "메시지가 삭제되었습니다."),
    CHECK_MESSAGE("CHAT-003", "메시지가 읽음 처리되었습니다."),
    READ_MESSAGES("CHAT-004", "메시지 목록이 조회되었습니다."),
    GENERATED_PRESIGNED_URL("CHAT-005", "프리사인드 URL이 생성되었습니다.");

    private final String code;
    private final String message;

    ChatMessageCode(String code, String message) {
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
