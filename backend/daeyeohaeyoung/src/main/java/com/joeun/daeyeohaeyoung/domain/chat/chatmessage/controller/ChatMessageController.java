package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.controller;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.ChatMessageDto;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.LastReadRequest;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.service.ChatMessageService;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;

@Slf4j
@Controller
@RequiredArgsConstructor
public class ChatMessageController {

    private final ChatMessageService chatMessageService;
    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/chat.send.{chatRoomId}")
    @SendTo("/topic/chat/{chatRoomId}")
    public ChatMessageDto sendMessage(
            @DestinationVariable Long chatRoomId,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            ChatMessageDto message
    ) {
        log.info("Received message: {}", message);
        // 이미지 메세지인 경우, pre-signed URL 처리를 추후 진행할 예정
        ChatMessageDto returnMessage = chatMessageService.saveChatMessage(message, chatRoomId, userDetails.getId());
        return returnMessage;
    }

    @MessageMapping("/chat/last-read")
    public void updateLastRead(LastReadRequest request, @AuthenticationPrincipal CustomUserDetails userDetails) {
        chatMessageService.updateLastRead(request.chatRoomId(), userDetails.getId(), request.lastReadMessageId());
    }
}
