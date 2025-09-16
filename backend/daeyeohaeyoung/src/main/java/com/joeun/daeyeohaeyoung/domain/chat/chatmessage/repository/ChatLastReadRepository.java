package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.ChatLastRead;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatLastReadRepository extends JpaRepository<ChatLastRead, Long> {
}
