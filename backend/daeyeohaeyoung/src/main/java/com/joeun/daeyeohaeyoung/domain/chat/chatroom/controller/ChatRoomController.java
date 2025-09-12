package com.joeun.daeyeohaeyoung.domain.chat.chatroom.controller;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.api.ChatRoomApi;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.web.ChatRoomCode;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/chat/rooms")
@Validated
public class ChatRoomController implements ChatRoomApi {

    @PostMapping
    public ApiResponse<ChatRoomResponse> createChatRoom(@RequestParam Long itemId) {
        return ApiResponse.ok(ChatRoomCode.CREATE_CHATROOM,
                ChatRoomResponse.builder()
                        .chatRoomId(1L)
                        .chatRoomName("Chat Room for Item " + itemId)
                        .lastMessage("Welcome to the chat room!")
                        .lastMessageTime(LocalDateTime.now())
                        .unreadCount(0)
                        .build());
    }

    @GetMapping
    public ApiResponse<List<ChatRoomResponse>> getChatRooms() {
        List<ChatRoomResponse> chatRooms = List.of(
                ChatRoomResponse.builder()
                        .chatRoomId(1L)
                        .chatRoomName("Chat Room 1")
                        .lastMessage("Hello!")
                        .lastMessageTime(LocalDateTime.now().minusMinutes(5))
                        .unreadCount(2)
                        .build(),
                ChatRoomResponse.builder()
                        .chatRoomId(2L)
                        .chatRoomName("Chat Room 2")
                        .lastMessage("How are you?")
                        .lastMessageTime(LocalDateTime.now().minusHours(1))
                        .unreadCount(0)
                        .build()
        );
        return ApiResponse.ok(ChatRoomCode.VIEW_CHATROOM, chatRooms);
    }

    @GetMapping("/{chatRoomId}")
    public ApiResponse<ChatRoomResponse> getChatRoomDetails(@PathVariable Long chatRoomId) {
        return ApiResponse.ok(ChatRoomCode.VIEW_CHATROOM,
                ChatRoomResponse.builder()
                        .chatRoomId(chatRoomId)
                        .chatRoomName("Chat Room " + chatRoomId)
                        .lastMessage("Last message in chat room " + chatRoomId)
                        .lastMessageTime(LocalDateTime.now().minusMinutes(10))
                        .unreadCount(1)
                        .build());
    }

    @DeleteMapping("/{chatRoomId}")
    public ApiResponse<Void> deleteChatRoom(@PathVariable Long chatRoomId) {
        return ApiResponse.ok(ChatRoomCode.DELETE_CHATROOM);
    }
}
