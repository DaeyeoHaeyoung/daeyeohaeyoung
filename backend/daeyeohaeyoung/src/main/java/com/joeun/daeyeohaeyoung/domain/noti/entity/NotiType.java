package com.joeun.daeyeohaeyoung.domain.noti.entity;

public enum NotiType {
    CHAT_MESSAGE("새로운 채팅 메시지", "새로운 채팅 메시지가 도착했습니다.");


    private final String title;
    private final String message;

    NotiType(String title, String message) {
        this.title = title;
        this.message = message;
    }

    public String getTitle() {
        return title;
    }

    public String getMessage() {
        return message;
    }

}
