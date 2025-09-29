package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto;

import lombok.Builder;

import java.util.List;

public record ChatMessageSliceResponse(
        List<ChatMessageDto> messages,
        Long nextCursorId,
        boolean hasNext
) {
    @Builder
    public ChatMessageSliceResponse(
            List<ChatMessageDto> messages,
            Long nextCursorId,
            boolean hasNext
    ) {
        this.messages = messages;
        this.nextCursorId = nextCursorId;
        this.hasNext = hasNext;
    }
}
