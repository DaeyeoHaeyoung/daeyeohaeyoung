package com.joeun.daeyeohaeyoung.domain.noti.dto;

import com.joeun.daeyeohaeyoung.domain.noti.entity.NotiType;
import lombok.Builder;

public record NotificationRequest(
        NotiType notiType,
        Long userId
) {
    @Builder
    public NotificationRequest {
    }
}