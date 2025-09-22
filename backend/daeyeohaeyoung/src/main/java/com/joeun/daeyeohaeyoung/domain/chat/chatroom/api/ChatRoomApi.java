package com.joeun.daeyeohaeyoung.domain.chat.chatroom.api;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomRequest;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import com.joeun.daeyeohaeyoung.global.web.wrappers.chat.ChatRoomResponseListWrapper;
import com.joeun.daeyeohaeyoung.global.web.wrappers.chat.ChatRoomResponseWrapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

@Tag(name = "채팅방 API", description = "채팅방 관련 API")
public interface ChatRoomApi {

    @Operation(summary = "채팅방 생성", description = "특정 아이템에 대한 채팅방을 생성합니다.")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "성공",
            content = @Content(schema = @Schema(implementation = ChatRoomResponseWrapper.class))
    )
    public ApiResponse<Void> createChatRoom(@PathVariable @Valid Long itemId,
                                            @RequestParam @Valid Long targetUserId,
                                            @AuthenticationPrincipal CustomUserDetails userDetails,
                                            @RequestBody @Valid ChatRoomRequest chatRoomRequest);

    @Operation(summary = "아이템 채팅방 목록 조회", description = "현재 사용자가 참여하고 있는 채팅방 목록을 조회합니다.")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "성공",
            content = @Content(schema = @Schema(implementation = ChatRoomResponseListWrapper.class))
    )
    public ApiResponse<List<ChatRoomResponse>> getChatRooms(@PathVariable @Valid Long itemId, @AuthenticationPrincipal CustomUserDetails userDetails);

    @Operation(summary = "유저 채팅방 목록 조회", description = "현재 사용자가 참여하고 있는 채팅방 목록을 조회합니다.")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "성공",
            content = @Content(schema = @Schema(implementation = ChatRoomResponseListWrapper.class))
    )
    public ApiResponse<List<ChatRoomResponse>> getChatRooms(@AuthenticationPrincipal CustomUserDetails userDetails);

    @Operation(summary = "채팅방 삭제", description = "특정 채팅방을 삭제합니다.")
    public ApiResponse<Void> deleteChatRoom(@PathVariable Long chatRoomId, @AuthenticationPrincipal CustomUserDetails userDetails);
}
