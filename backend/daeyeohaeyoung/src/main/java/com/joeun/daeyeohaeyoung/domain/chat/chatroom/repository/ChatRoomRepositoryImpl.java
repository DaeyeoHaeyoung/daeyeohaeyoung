package com.joeun.daeyeohaeyoung.domain.chat.chatroom.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.QChatLastRead;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.QChatMessage;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.QChatRoom;
import com.joeun.daeyeohaeyoung.domain.user.entity.QUser;
import com.querydsl.core.Tuple;
import com.querydsl.core.types.dsl.CaseBuilder;
import com.querydsl.core.types.dsl.NumberExpression;
import com.querydsl.core.types.dsl.StringExpression;
import com.querydsl.jpa.JPAExpressions;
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
        QChatRoom cr = QChatRoom.chatRoom;
        QChatMessage mLast = new QChatMessage("mLast");
        QChatMessage m2    = new QChatMessage("m2");
        QChatMessage mu    = new QChatMessage("mu");
        QChatLastRead lr = QChatLastRead.chatLastRead;
        QUser u1 = new QUser("u1");
        QUser u2 = new QUser("u2");

        NumberExpression<Long> lastReadId = lr.chatMessage.id.coalesce(0L);
        NumberExpression<Integer> unreadExpr = new CaseBuilder()
                .when(mu.id.gt(lastReadId)).then(1)
                .otherwise(0)
                .sum();

        NumberExpression<Long> otherUserIdExpr = new CaseBuilder()
                .when(u1.id.eq(userId)).then(u2.id)
                .otherwise(u1.id);

        StringExpression otherUserNameExpr = new CaseBuilder()
                .when(u1.id.eq(userId)).then(u2.name)
                .otherwise(u1.name);

        StringExpression opponentProfileImageExpr = new CaseBuilder()
                .when(u1.id.eq(userId)).then(u2.profileImage)
                .otherwise(u1.profileImage);

        List<Tuple> rows = queryFactory
                .select(
                        cr.id,
                        cr.item.id,
                        cr.name,
                        cr.item.imageKey,
                        mLast.content,
                        mLast.createdAt,
                        otherUserIdExpr,
                        otherUserNameExpr,
                        opponentProfileImageExpr,
                        unreadExpr
                )
                .from(cr)
                .leftJoin(cr.user1, u1)
                .leftJoin(cr.user2, u2)
                .leftJoin(lr).on(lr.chatRoom.id.eq(cr.id)
                        .and(lr.user.id.eq(userId)))
                .leftJoin(mLast).on(mLast.id.eq(
                        JPAExpressions
                                .select(m2.id.max())
                                .from(m2)
                                .where(m2.chatRoom.id.eq(cr.id))
                ))
                .leftJoin(mu).on(mu.chatRoom.id.eq(cr.id))
                .where(
                        cr.item.id.eq(itemId)
                                .and(cr.user1.id.eq(userId).or(cr.user2.id.eq(userId)))
                )
                .groupBy(
                        cr.id, cr.item.id, cr.name, cr.item.imageKey,
                        mLast.content, mLast.createdAt,
                        lr.chatMessage.id,
                        u1.id, u1.name, u1.profileImage,
                        u2.id, u2.name, u2.profileImage
                )
                .fetch();

        return mapToChatRoomResponse(rows, cr, mLast, otherUserIdExpr, otherUserNameExpr, opponentProfileImageExpr, unreadExpr);
    }

    @Override
    public List<ChatRoomResponse> getChatRooms(Long userId) {
        QChatRoom cr = QChatRoom.chatRoom;
        QChatMessage mLast = new QChatMessage("mLast");
        QChatMessage m2    = new QChatMessage("m2");
        QChatMessage mu    = new QChatMessage("mu");
        QChatLastRead lr = QChatLastRead.chatLastRead;
        QUser u1 = new QUser("u1");
        QUser u2 = new QUser("u2");

        NumberExpression<Long> lastReadId = lr.chatMessage.id.coalesce(0L);
        NumberExpression<Integer> unreadExpr = new CaseBuilder()
                .when(mu.id.gt(lastReadId)).then(1)
                .otherwise(0)
                .sum();

        NumberExpression<Long> otherUserIdExpr = new CaseBuilder()
                .when(u1.id.eq(userId)).then(u2.id)
                .otherwise(u1.id);

        StringExpression otherUserNameExpr = new CaseBuilder()
                .when(u1.id.eq(userId)).then(u2.name)
                .otherwise(u1.name);

        StringExpression opponentProfileImageExpr = new CaseBuilder()
                .when(u1.id.eq(userId)).then(u2.profileImage)
                .otherwise(u1.profileImage);

        List<Tuple> rows = queryFactory
                .select(
                        cr.id,
                        cr.item.id,
                        cr.name,
                        cr.item.imageKey,
                        mLast.content,
                        mLast.createdAt,
                        otherUserIdExpr,
                        otherUserNameExpr,
                        opponentProfileImageExpr,
                        unreadExpr
                )
                .from(cr)
                .leftJoin(cr.user1, u1)
                .leftJoin(cr.user2, u2)
                .leftJoin(lr).on(lr.chatRoom.id.eq(cr.id)
                        .and(lr.user.id.eq(userId)))
                .leftJoin(mLast).on(mLast.id.eq(
                        JPAExpressions
                                .select(m2.id.max())
                                .from(m2)
                                .where(m2.chatRoom.id.eq(cr.id))
                ))
                .leftJoin(mu).on(mu.chatRoom.id.eq(cr.id))
                .where(cr.user1.id.eq(userId).or(cr.user2.id.eq(userId)))
                .groupBy(
                        cr.id, cr.item.id, cr.name, cr.item.imageKey,
                        mLast.content, mLast.createdAt,
                        lr.chatMessage.id,
                        u1.id, u1.name, u1.profileImage,
                        u2.id, u2.name, u2.profileImage
                )
                .fetch();

        return mapToChatRoomResponse(rows, cr, mLast, otherUserIdExpr, otherUserNameExpr, opponentProfileImageExpr, unreadExpr);
    }

    private List<ChatRoomResponse> mapToChatRoomResponse(
            List<Tuple> rows,
            QChatRoom cr,
            QChatMessage mLast,
            NumberExpression<Long> otherUserIdExpr,
            StringExpression otherUserNameExpr,
            StringExpression opponentProfileImageExpr,
            NumberExpression<Integer> unreadExpr
    ) {
        return rows.stream()
                .map(t -> ChatRoomResponse.builder()
                        .chatRoomId(t.get(cr.id))
                        .itemId(t.get(cr.item.id))
                        .chatRoomName(t.get(cr.name))
                        .lastMessage(t.get(mLast.content))
                        .otherUserId(t.get(otherUserIdExpr))
                        .otherUserName(t.get(otherUserNameExpr))
                        .itemImageUrl(t.get(cr.item.imageKey))
                        .opponentProfileImageUrl(t.get(opponentProfileImageExpr))
                        .lastMessageTime(t.get(mLast.createdAt))
                        .unreadCount(t.get(unreadExpr))
                        .build()
                )
                .toList();
    }
}