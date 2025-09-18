package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.controller;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.api.ChatMessageApi;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.ChatMessageDto;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.ChatMessageSliceResponse;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.service.ChatMessageService;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.web.ChatMessageCode;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/chat/rooms")
@Validated
public class ChatMessageRestController implements ChatMessageApi {

    private final ChatMessageService chatMessageService;

    @GetMapping("/{chatRoomId}/messages")
    public ApiResponse<ChatMessageSliceResponse> getChatMessages(
            @PathVariable Long chatRoomId,
            @RequestParam(required = false) Long cursorId,
            @RequestParam(defaultValue = "20") int size
    ) {
        ChatMessageSliceResponse response = chatMessageService.getChatMessages(chatRoomId, cursorId, size);
        return ApiResponse.ok(ChatMessageCode.READ_MESSAGES, response);
    }


//    @PostMapping("/{chatRoomId}/files/presign")
//    public ApiResponse<FilePresignedUrlResponse> generatePresignedUrl(Long chatRoomId, String fileName) {
//        String presignedUrl = "https://example.com/presigned-url-for/" + fileName;
//        return ApiResponse.ok(ChatMessageCode.GENERATED_PRESIGNED_URL,
//                FilePresignedUrlResponse.builder()
//                        .presignedUrl(presignedUrl)
//                        .fileUrl("/files/" + fileName)
//                        .build()
//        );
//    }
}
