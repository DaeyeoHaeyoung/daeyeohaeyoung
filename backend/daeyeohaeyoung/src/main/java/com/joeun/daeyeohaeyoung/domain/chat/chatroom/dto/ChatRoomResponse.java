package com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto;

import lombok.Builder;

import java.time.LocalDateTime;

public record ChatRoomResponse(
    Long chatRoomId,
    String chatRoomName,
    String lastMessage,
    Long otherUserId,
    String otherUserName,
    LocalDateTime lastMessageTime,
    Integer unreadCount
) {
    @Builder
    public ChatRoomResponse(
        Long chatRoomId,
        String chatRoomName,
        String lastMessage,
        Long otherUserId,
        String otherUserName,
        LocalDateTime lastMessageTime,
        Integer unreadCount
    ) {
        this.chatRoomId = chatRoomId;
        this.chatRoomName = chatRoomName;
        this.lastMessage = lastMessage;
        this.otherUserId = otherUserId;
        this.otherUserName = otherUserName;
        this.lastMessageTime = lastMessageTime;
        this.unreadCount = unreadCount;
    }
}
