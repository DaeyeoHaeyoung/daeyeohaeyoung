package com.joeun.daeyeohaeyoung.domain.chat.chatroom.repository;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse;
import jakarta.validation.Valid;

import java.util.List;

public interface CustomChatRoomRepository {
    List<ChatRoomResponse> getChatRooms(Long itemId, Long userId);

    List<ChatRoomResponse> getChatRooms(Long userId);
}
