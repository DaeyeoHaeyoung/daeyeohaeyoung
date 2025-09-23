package com.joeun.daeyeohaeyoung.global.web.wrappers.chat;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse;
import com.joeun.daeyeohaeyoung.global.web.ApiResponseWrapper;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(name = "ChatRoomResponseWrapper")
public class ChatRoomResponseWrapper extends ApiResponseWrapper<ChatRoomResponse> {
    public ChatRoomResponseWrapper() {
        super("SUCCESS", "성공적으로 처리되었습니다.",
                new com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse(1L, 1L,"채팅방 이름", "마지막 메시지", 1L, "방승철", "image.com", "image.com", LocalDateTime.now(), 0));
    }
}
