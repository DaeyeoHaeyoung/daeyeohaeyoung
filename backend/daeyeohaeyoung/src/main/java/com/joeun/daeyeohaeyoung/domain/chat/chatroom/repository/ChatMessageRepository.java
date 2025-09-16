package com.joeun.daeyeohaeyoung.domain.chat.chatroom.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
}
