package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.ChatRoom;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.MessageType;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.global.annotation.SnowflakeId;
import com.joeun.daeyeohaeyoung.global.domain.BaseEntity;
import jakarta.persistence.*;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

@Entity
@Table(name = "chat_message")
@NoArgsConstructor
@Getter
public class ChatMessage extends BaseEntity {

    @Id
    @SnowflakeId
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chat_room_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ChatRoom chatRoom;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "user_name", nullable = false)
    private String userName;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "message_type", nullable = false)
    @Enumerated(EnumType.STRING)
    private MessageType messageType;

    @Builder
    public ChatMessage(ChatRoom chatRoom, User user, String userName, String content, MessageType messageType) {
        this.chatRoom = chatRoom;
        this.user = user;
        this.userName = userName;
        this.content = content;
        this.messageType = messageType;
    }
}
