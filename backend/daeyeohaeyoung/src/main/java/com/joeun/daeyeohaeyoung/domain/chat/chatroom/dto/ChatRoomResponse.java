package com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto;

import lombok.Builder;

import java.time.LocalDateTime;

public record ChatRoomResponse(
    Long chatRoomId,
    String chatRoomName,
    String lastMessage,
    LocalDateTime lastMessageTime,
    Integer unreadCount
) {
    @Builder
    public ChatRoomResponse(
        Long chatRoomId,
        String chatRoomName,
        String lastMessage,
        LocalDateTime lastMessageTime,
        Integer unreadCount
    ) {
        this.chatRoomId = chatRoomId;
        this.chatRoomName = chatRoomName;
        this.lastMessage = lastMessage;
        this.lastMessageTime = lastMessageTime;
        this.unreadCount = unreadCount;
    }
}
