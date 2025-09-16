package com.joeun.daeyeohaeyoung.domain.chat.chatroom.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.ChatLastRead;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatLastReadRepository extends JpaRepository<ChatLastRead, Long> {
}
