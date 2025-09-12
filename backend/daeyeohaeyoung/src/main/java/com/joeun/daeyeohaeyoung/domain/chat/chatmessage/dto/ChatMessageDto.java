package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto;

import lombok.Builder;

import java.time.LocalDateTime;

public record ChatMessageDto(
    Long id,
    Long chatRoomId,
    Long userId,
    String userName,
    String content,
    String messageType,
    LocalDateTime createdAt
) {
    @Builder
    public ChatMessageDto(
        Long id,
        Long chatRoomId,
        Long userId,
        String userName,
        String content,
        String messageType,
        LocalDateTime createdAt
    ) {
        this.id = id;
        this.chatRoomId = chatRoomId;
        this.userId = userId;
        this.userName = userName;
        this.content = content;
        this.messageType = messageType;
        this.createdAt = createdAt;
    }
}
