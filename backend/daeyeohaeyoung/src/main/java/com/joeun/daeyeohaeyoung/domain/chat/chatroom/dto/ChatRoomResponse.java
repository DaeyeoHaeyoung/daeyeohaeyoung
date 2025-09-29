package com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto;

import lombok.Builder;

import java.time.LocalDateTime;

public record ChatRoomResponse(
    Long chatRoomId,
    Long itemId,
    String chatRoomName,
    String lastMessage,
    Long otherUserId,
    String otherUserName,
    String itemImageUrl,
    String opponentProfileImageUrl,
    LocalDateTime lastMessageTime,
    Integer unreadCount
) {
    @Builder
    public ChatRoomResponse(
        Long chatRoomId,
        Long itemId,
        String chatRoomName,
        String lastMessage,
        Long otherUserId,
        String otherUserName,
        String itemImageUrl,
        String opponentProfileImageUrl,
        LocalDateTime lastMessageTime,
        Integer unreadCount
    ) {
        this.chatRoomId = chatRoomId;
        this.itemId = itemId;
        this.chatRoomName = chatRoomName;
        this.lastMessage = lastMessage;
        this.otherUserId = otherUserId;
        this.otherUserName = otherUserName;
        this.itemImageUrl = itemImageUrl;
        this.opponentProfileImageUrl = opponentProfileImageUrl;
        this.lastMessageTime = lastMessageTime;
        this.unreadCount = unreadCount;
    }
}
