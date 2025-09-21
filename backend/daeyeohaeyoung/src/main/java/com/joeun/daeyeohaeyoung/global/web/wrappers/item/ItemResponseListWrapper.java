package com.joeun.daeyeohaeyoung.global.web.wrappers.item;

import com.joeun.daeyeohaeyoung.domain.item.dto.ItemResponse;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(name = "ItemResponseListWrapper", description = "아이템 리스트 응답")
public class ItemResponseListWrapper {
    @Schema(description = "응답 코드", example = "SUCCESS")
    public String code = "SUCCESS";

    @Schema(description = "응답 메시지", example = "성공적으로 처리되었습니다.")
    public String message = "성공적으로 처리되었습니다.";

    @ArraySchema(arraySchema = @Schema(description = "응답 데이터(배열)"),
            schema = @Schema(implementation = ItemResponse.class))
    public List<ItemResponse> data;
}
