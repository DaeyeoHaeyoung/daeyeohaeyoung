package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.ChatLastRead;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.ChatRoom;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ChatLastReadRepository extends JpaRepository<ChatLastRead, Long> {
    Optional<ChatLastRead> findTop1ByChatRoomAndUserOrderByChatMessageIdDesc(ChatRoom chatRoom, User user);
}
