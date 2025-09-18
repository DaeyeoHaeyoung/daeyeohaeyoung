package com.joeun.daeyeohaeyoung.domain.chat.chatroom.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.ChatRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {
    @Query("SELECT c FROM ChatRoom c " +
            "WHERE c.item.id = :itemId " +
            "AND (c.user1.id = :userId OR c.user2.id = :userId)")
    List<ChatRoom> findByItemIdAndUser(@Param("itemId") Long itemId,
                                       @Param("userId") Long userId);
}
