package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.ChatRoom;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

@Entity
@Table(name = "chat_last_read", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"chat_room_id", "user_id"})
})
@NoArgsConstructor
@Getter
public class ChatLastRead {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chat_room_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ChatRoom chatRoom;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chat_message_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ChatMessage chatMessage;

    @Builder
    public ChatLastRead(ChatRoom chatRoom, User user, ChatMessage chatMessage) {
        this.chatRoom = chatRoom;
        this.user = user;
        this.chatMessage = chatMessage;
    }

    public void updateChatMessage(ChatMessage message) {
        this.chatMessage = message;
    }
}
