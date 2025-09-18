package com.joeun.daeyeohaeyoung.domain.chat.chatroom.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.ChatRoom;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {
}
