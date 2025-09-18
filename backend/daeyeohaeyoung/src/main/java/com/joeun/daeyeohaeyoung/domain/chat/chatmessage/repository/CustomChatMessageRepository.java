package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.ChatMessage;

import java.util.List;

public interface CustomChatMessageRepository {
    public List<ChatMessage> findMessages(Long chatRoomId, Long cursorId, int size);
}
