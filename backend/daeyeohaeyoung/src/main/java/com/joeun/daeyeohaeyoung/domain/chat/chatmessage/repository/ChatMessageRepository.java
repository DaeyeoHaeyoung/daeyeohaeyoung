package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.ChatLastRead;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.ChatMessage;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.ChatRoom;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByChatRoomId(Long chatRoomId);

    @Query("SELECT m FROM ChatMessage m " +
            "WHERE m.chatRoom.id = :chatRoomId " +
            "AND (:cursorId IS NULL OR m.id < :cursorId) " +
            "ORDER BY m.id DESC")
    List<ChatMessage> findMessages(
            @Param("chatRoomId") Long chatRoomId,
            @Param("cursorId") Long cursorId,
            Pageable pageable
    );
}
