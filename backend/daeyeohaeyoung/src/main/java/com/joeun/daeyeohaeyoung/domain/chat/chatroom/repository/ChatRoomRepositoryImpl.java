package com.joeun.daeyeohaeyoung.domain.chat.chatroom.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse;
import com.querydsl.jpa.impl.JPAQueryFactory;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
@RequiredArgsConstructor
public class ChatRoomRepositoryImpl implements CustomChatRoomRepository {

    private final JPAQueryFactory queryFactory;

    @Override
    public List<ChatRoomResponse> getChatRooms(Long itemId, Long userId) {
        return List.of();
    }
}
