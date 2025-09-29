package com.joeun.daeyeohaeyoung.domain.chat.chatroom.controller;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.api.ChatRoomApi;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomRequest;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.service.ChatRoomService;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.web.ChatRoomCode;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/items")
@Validated
public class ChatRoomController implements ChatRoomApi {

    private final ChatRoomService chatRoomService;

    @PostMapping("/{itemId}/chat")
    public ApiResponse<Void> createChatRoom(@PathVariable @Valid Long itemId,
                                                        @RequestParam @Valid Long targetUserId,
                                                        @AuthenticationPrincipal CustomUserDetails userDetails,
                                                        @RequestBody @Valid ChatRoomRequest chatRoomRequest) {
        chatRoomService.createChatRoom(chatRoomRequest, itemId, userDetails.getId(), targetUserId);
        return ApiResponse.ok(ChatRoomCode.CREATE_CHATROOM);
    }

    @GetMapping("/{itemId}/chat/rooms")
    public ApiResponse<List<ChatRoomResponse>> getChatRooms(@PathVariable @Valid Long itemId, @AuthenticationPrincipal CustomUserDetails userDetails) {
        List<ChatRoomResponse> chatRooms = chatRoomService.getChatRooms(itemId, userDetails.getId());
        return ApiResponse.ok(ChatRoomCode.VIEW_CHATROOM, chatRooms);
    }

    @GetMapping("/chat/rooms")
    public ApiResponse<List<ChatRoomResponse>> getChatRooms(@AuthenticationPrincipal CustomUserDetails userDetails) {
        List<ChatRoomResponse> chatRooms = chatRoomService.getChatRooms(userDetails.getId());
        return ApiResponse.ok(ChatRoomCode.VIEW_CHATROOM, chatRooms);
    }

    @DeleteMapping("/{chatRoomId}")
    public ApiResponse<Void> deleteChatRoom(@PathVariable Long chatRoomId, @AuthenticationPrincipal CustomUserDetails userDetails) {
        chatRoomService.deleteChatRoom(chatRoomId, userDetails.getId());
        return ApiResponse.ok(ChatRoomCode.DELETE_CHATROOM);
    }
}
