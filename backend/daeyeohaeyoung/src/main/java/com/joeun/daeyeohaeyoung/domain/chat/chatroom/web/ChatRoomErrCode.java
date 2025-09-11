package com.joeun.daeyeohaeyoung.domain.chat.chatroom.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum ChatRoomErrCode implements StatusCode {
    CHATROOM_NOT_FOUND("CHATROOM-ERR-001", "채팅방을 찾을 수 없습니다."),
    USER_NOT_IN_CHATROOM("CHATROOM-ERR-002", "사용자가 채팅방에 속해 있지 않습니다."),
    CHATROOM_ALREADY_EXISTS("CHATROOM-ERR-003", "이미 존재하는 채팅방입니다.");

    private final String code;
    private final String message;

    ChatRoomErrCode(String code, String message) {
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
