package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.controller;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.api.ChatMessageApi;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.ChatMessageDto;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.FilePresignedUrlResponse;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.web.ChatMessageCode;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/chat/rooms")
@Validated
public class ChatMessageController implements ChatMessageApi {

    @GetMapping("/{chatRoomId}/messages")
    public ApiResponse<List<ChatMessageDto>> getChatMessages(Long chatRoomId) {
        List<ChatMessageDto> messages = List.of(
                ChatMessageDto.builder()
                        .id(1L)
                        .userId(1L)
                        .content("Hi there!")
                        .chatRoomId(1L)
                        .messageType("TEXT")
                        .createdAt(LocalDateTime.now())
                        .build(),
                ChatMessageDto.builder()
                        .id(2L)
                        .userId(2L)
                        .content("Bye there!")
                        .chatRoomId(2L)
                        .messageType("TEXT")
                        .createdAt(LocalDateTime.now())
                        .build()
        );
        return ApiResponse.ok(ChatMessageCode.READ_MESSAGES, messages);
    }

    @PostMapping("/{chatRoomId}/files/presign")
    public ApiResponse<FilePresignedUrlResponse> generatePresignedUrl(Long chatRoomId, String fileName) {
        String presignedUrl = "https://example.com/presigned-url-for/" + fileName;
        return ApiResponse.ok(ChatMessageCode.GENERATED_PRESIGNED_URL,
                FilePresignedUrlResponse.builder()
                        .presignedUrl(presignedUrl)
                        .fileUrl("/files/" + fileName)
                        .build()
        );
    }
}
