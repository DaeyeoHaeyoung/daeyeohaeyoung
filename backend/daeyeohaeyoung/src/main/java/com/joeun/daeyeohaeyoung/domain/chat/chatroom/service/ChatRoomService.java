package com.joeun.daeyeohaeyoung.domain.chat.chatroom.service;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomRequest;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.entity.ChatRoom;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.repository.ChatRoomRepository;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.repository.CustomChatRoomRepository;
import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.item.repository.ItemRepository;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ChatRoomService {

    private final ChatRoomRepository chatRoomRepository;
    private final CustomChatRoomRepository customChatRoomRepository;
    private final UserRepository userRepository;
    private final ItemRepository itemRepository;

    @Transactional
    public void createChatRoom(ChatRoomRequest request, Long itemId, Long userId, Long targetUserId) {

        Item item = itemRepository.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("Item not found"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new IllegalArgumentException("Target user not found"));

        ChatRoom chatRoom = ChatRoom.builder()
                .item(item)
                .user1(user)
                .user2(targetUser)
                .name(request.name())
                .build();

        chatRoomRepository.save(chatRoom);
    }

    @Transactional(readOnly = true)
    public List<ChatRoomResponse> getChatRooms(Long itemId, Long userId) {
        return customChatRoomRepository.getChatRooms(itemId, userId);
    }

    @Transactional(readOnly = true)
    public List<ChatRoomResponse> getChatRooms(Long userId) {
        return customChatRoomRepository.getChatRooms(userId);
    }

    @Transactional
    public void deleteChatRoom(Long chatRoomId, Long userId) {
        ChatRoom chatRoom = chatRoomRepository.findById(chatRoomId)
                .orElseThrow(() -> new IllegalArgumentException("Chat room not found"));

        if (!chatRoom.getUser1().getId().equals(userId) && !chatRoom.getUser2().getId().equals(userId)) {
            throw new IllegalArgumentException("User not authorized to delete this chat room");
        }

        chatRoomRepository.delete(chatRoom);
    }
}
