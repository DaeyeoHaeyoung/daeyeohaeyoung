package com.joeun.daeyeohaeyoung.global.common.event;

import com.joeun.daeyeohaeyoung.domain.user.entity.ActionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class UserActionEvent {
    private Long userId;
    private Long itemId;
    private ActionType actionType;
    private String actionValue;
    private LocalDateTime timestamp;

    @Builder
    public UserActionEvent(Long userId, Long itemId, ActionType actionType, String actionValue) {
        this.userId = userId;
        this.itemId = itemId;
        this.actionType = actionType;
        this.actionValue = actionValue;
        this.timestamp = LocalDateTime.now();
    }
}