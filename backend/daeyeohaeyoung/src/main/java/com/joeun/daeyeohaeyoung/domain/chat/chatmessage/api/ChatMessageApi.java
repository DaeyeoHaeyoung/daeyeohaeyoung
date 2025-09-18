package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.api;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.ChatMessageDto;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.ChatMessageSliceResponse;
import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.FilePresignedUrlResponse;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import com.joeun.daeyeohaeyoung.global.web.wrappers.chat.ChatMessageDtoListWrapper;
import com.joeun.daeyeohaeyoung.global.web.wrappers.chat.FilePresignedUrlResponseWrapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

@Tag(name = "채팅 메세지 API", description = "채팅 메세지 관련 API")
public interface ChatMessageApi {

    @Operation(summary = "채팅 메세지 목록 조회", description = "특정 채팅방의 채팅 메세지 목록을 조회합니다.")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "성공",
            content = @Content(schema = @Schema(implementation = ChatMessageDtoListWrapper.class))
    )
    public ApiResponse<ChatMessageSliceResponse> getChatMessages(
            @PathVariable Long chatRoomId,
            @RequestParam(required = false) Long cursorId,
            @RequestParam(defaultValue = "20") int size
    );

//    @Operation(summary = "파일 업로드를 위한 Presigned URL 생성", description = "특정 채팅방에 파일을 업로드하기 위한 Presigned URL을 생성합니다.")
//    @io.swagger.v3.oas.annotations.responses.ApiResponse(
//            responseCode = "200",
//            description = "성공",
//            content = @Content(schema = @Schema(implementation = FilePresignedUrlResponseWrapper.class))
//    )
//    public ApiResponse<FilePresignedUrlResponse> generatePresignedUrl(Long chatRoomId, String fileName);
}
