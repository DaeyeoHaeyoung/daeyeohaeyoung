package com.joeun.daeyeohaeyoung.domain.chat.chatroom.web;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;

public enum ChatRoomCode implements StatusCode {
    CREATE_CHATROOM("CHATROOM-001", "채팅방이 생성되었습니다."),
    VIEW_CHATROOM("CHATROOM-002", "채팅방을 조회했습니다."),
    DELETE_CHATROOM("CHATROOM-003", "채팅방이 삭제되었습니다."),
    ENTER_CHATROOM("CHATROOM-004", "채팅방에 입장했습니다.");

    private final String code;
    private final String message;

    ChatRoomCode(String code, String message) {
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
