package com.joeun.daeyeohaeyoung.global.common.event;

import com.joeun.daeyeohaeyoung.domain.user.entity.ActionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
@NoArgsConstructor
public class UserActionEvent implements KafkaEvent {
    private Long userId;
    private Long itemId;
    private ActionType actionType;
    private Double actionValue;
    private LocalDateTime timestamp;

    @Builder
    public UserActionEvent(Long userId, Long itemId, ActionType actionType, Double actionValue) {
        this.userId = userId;
        this.itemId = itemId;
        this.actionType = actionType;
        this.actionValue = actionValue;
        this.timestamp = LocalDateTime.now();
    }

    @Override
    public String getEventType() {
        return EventType.USER_ACTION.name();
    }
}