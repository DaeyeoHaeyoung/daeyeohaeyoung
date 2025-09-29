package com.joeun.daeyeohaeyoung.global.web.wrappers.chat;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.ChatMessageDto;
import com.joeun.daeyeohaeyoung.domain.chat.chatroom.dto.ChatRoomResponse;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(name = "ChatMessageDtoListWrapper", description = "특정 채팅방 메세지 조회 응답")
public class ChatMessageDtoListWrapper {

    @Schema(description = "응답 코드", example = "SUCCESS")
    public String code = "SUCCESS";

    @Schema(description = "응답 메시지", example = "성공적으로 처리되었습니다.")
    public String message = "성공적으로 처리되었습니다.";

    @ArraySchema(arraySchema = @Schema(description = "응답 데이터(배열)"),
            schema = @Schema(implementation = ChatMessageDto.class))
    public List<ChatMessageDto> data;
}
