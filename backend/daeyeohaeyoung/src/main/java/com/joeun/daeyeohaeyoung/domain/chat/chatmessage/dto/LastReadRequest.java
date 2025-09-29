package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto;

public record LastReadRequest(
        Long chatRoomId,
        Long lastReadMessageId
) {
}
