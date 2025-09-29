package com.joeun.daeyeohaeyoung.domain.recommend.dto;

import com.joeun.daeyeohaeyoung.domain.user.entity.ActionType;

public record UserActionDto(
        Long userId,
        Long itemId,
        ActionType actionType,
        Double actionValue
) {
}
