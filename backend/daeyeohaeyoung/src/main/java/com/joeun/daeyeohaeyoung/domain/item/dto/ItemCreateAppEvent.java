package com.joeun.daeyeohaeyoung.domain.item.dto;

import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import lombok.Builder;

import java.time.LocalDateTime;

public record ItemCreateAppEvent(
        Long id,
        Long ownerId,
        String title,
        String name,
        String description,
        Long dailyRentAmount,
        Long damageCompAmount,
        Long lateFeeAmt,
        String imageKey,
        Double latitude,
        Double longitude,
        ItemStatus itemStatus,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        Integer maxRentalDays
) {
    @Builder
    public ItemCreateAppEvent {
    }
}
