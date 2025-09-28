package com.joeun.daeyeohaeyoung.domain.noti.dto;

import com.joeun.daeyeohaeyoung.domain.noti.entity.DeviceType;

public record NotiUserRequest(
        String token,
        DeviceType deviceType,
        boolean isActive
) {
}