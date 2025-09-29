package com.joeun.daeyeohaeyoung.domain.item.dto;

import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import lombok.Builder;

import java.math.BigDecimal;

public record ItemResponseByDistance(
        Long id,
        Long ownerId,
        String title,
        String name,
        String description,
        Long dailyRentAmount,
        Long damageCompAmount,
        Long lateFeeAmt,
        String imageKey,
        String imageUrl,
        ItemStatus status,
        Integer maxRentalDays,
        Location location,
        Double distance,
        String createdAt,
        String updatedAt,
        String ownerName,
        BigDecimal ownerReliabilityTemp,
        String ownerProfileImageUrl
) {
    @Builder
    public ItemResponseByDistance {
    }
}
