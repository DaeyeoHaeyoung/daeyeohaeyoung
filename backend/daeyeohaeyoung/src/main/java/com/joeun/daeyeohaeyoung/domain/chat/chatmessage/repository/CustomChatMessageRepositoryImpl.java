package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.ChatMessage;
import com.querydsl.jpa.impl.JPAQueryFactory;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

import static com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.QChatMessage.chatMessage;

@Repository
@RequiredArgsConstructor
public class CustomChatMessageRepositoryImpl implements CustomChatMessageRepository {

    private final JPAQueryFactory queryFactory;

    public List<ChatMessage> findMessages(Long chatRoomId, Long cursorId, int size) {
        return queryFactory.selectFrom(chatMessage)
                .where(chatMessage.chatRoom.id.eq(chatRoomId)
                        .and(cursorId != null ? chatMessage.id.lt(cursorId) : null))
                .orderBy(chatMessage.id.desc())
                .limit(size)
                .fetch();
    }
}
