package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.service;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.ChatMessageDto;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.ChatMessageSliceResponse;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.entity.ChatMessage;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.repository.ChatMessageRepository;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.repository.CustomChatMessageRepository;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.ChatRoom;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.repository.ChatRoomRepository;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ChatMessageService {

    private final ChatMessageRepository chatMessageRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final UserRepository userRepository;
    private final CustomChatMessageRepository customChatMessageRepository;

    @Transactional(readOnly = true)
    public ChatMessageSliceResponse getChatMessages(Long chatRoomId, Long cursorId, int size) {
        List<ChatMessageDto> messages = customChatMessageRepository.findMessages(chatRoomId, cursorId, size)
                .stream()
                .map(ChatMessageDto::fromEntity)
                .toList();

        Long nextCursorId = messages.isEmpty() ? null : messages.get(messages.size() - 1).id();

        return ChatMessageSliceResponse.builder()
                .messages(messages)
                .nextCursorId(nextCursorId)
                .hasNext(messages.size() == size)
                .build();
    }

    @Transactional
    public void saveChatMessage(ChatMessageDto message, Long chatRoomId, Long userId) {

        ChatRoom chatRoom = chatRoomRepository.findById(chatRoomId).orElseThrow(() ->
                new IllegalArgumentException("Chat room not found"));
        if (!chatRoom.getUser1().getId().equals(userId) && !chatRoom.getUser2().getId().equals(userId)) {
            throw new IllegalArgumentException("User not part of the chat room");
        }

        User user = userRepository.findById(userId).orElseThrow(() ->
                new IllegalArgumentException("User not found"));

        ChatMessage chatMessage = ChatMessage.builder()
                .chatRoom(chatRoom)
                .user(user)
                .userName(user.getName())
                .content(message.content())
                .messageType(message.messageType())
                .build();
        chatMessageRepository.save(chatMessage);
    }
}
