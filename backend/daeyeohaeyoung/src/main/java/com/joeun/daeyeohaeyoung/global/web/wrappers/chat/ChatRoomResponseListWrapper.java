package com.joeun.daeyeohaeyoung.global.web.wrappers.chat;

import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(name = "ChatRoomResponseListWrapper", description = "채팅방 목록 조회 응답")
public class ChatRoomResponseListWrapper {

    @Schema(description = "응답 코드", example = "SUCCESS")
    public String code = "SUCCESS";

    @Schema(description = "응답 메시지", example = "성공적으로 처리되었습니다.")
    public String message = "성공적으로 처리되었습니다.";

    @ArraySchema(arraySchema = @Schema(description = "응답 데이터(배열)"),
            schema = @Schema(implementation = ChatRoomResponse.class))
    public List<ChatRoomResponse> data;
}
