package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.ChatMessage;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.MessageType;
import lombok.Builder;

import java.time.LocalDateTime;

public record ChatMessageDto(
    @JsonSerialize(using = ToStringSerializer.class)
    Long id,
    Long chatRoomId,
    Long userId,
    String userName,
    String content,
    MessageType messageType,
    LocalDateTime createdAt
) {
    @Builder
    public ChatMessageDto(
        Long id,
        Long chatRoomId,
        Long userId,
        String userName,
        String content,
        MessageType messageType,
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

    public static ChatMessageDto fromEntity(ChatMessage chatMessage) {
        return ChatMessageDto.builder()
            .id(chatMessage.getId())
            .chatRoomId(chatMessage.getChatRoom().getId())
            .userId(chatMessage.getUser().getId())
            .userName(chatMessage.getUserName())
            .content(chatMessage.getContent())
            .messageType(chatMessage.getMessageType())
            .createdAt(chatMessage.getCreatedAt())
            .build();
    }
}
