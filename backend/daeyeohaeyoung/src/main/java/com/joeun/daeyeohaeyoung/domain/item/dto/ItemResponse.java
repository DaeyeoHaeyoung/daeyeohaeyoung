package com.joeun.daeyeohaeyoung.domain.item.dto;

import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;

import static com.joeun.daeyeohaeyoung.domain.item.entity.QItem.item;

@Schema(description = "아이템 응답")
public record ItemResponse(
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
        String createdAt,
        String updatedAt,
        String ownerName,
        BigDecimal ownerReliabilityTemp,
        String ownerProfileImageUrl
) {
    public static ItemResponse from(Item i) {
        return from(i, null, null, null, null); // 기본값
    }

    public static ItemResponse from(Item e, String imageUrl, String ownerName,
                                    BigDecimal ownerReliabilityTemp, String ownerProfileImageUrl) {
        return new ItemResponse(
                e.getId(),
                e.getOwnerId(),
                e.getTitle(),
                e.getName(),
                e.getDescription(),
                e.getDailyRentAmount(),
                e.getDamageCompAmount(),
                e.getLateFeeAmt(),
                e.getImageKey(),
                imageUrl,
                e.getStatus(),
                e.getMaxRentalDays(),
                new Location(e.getLocation().getY(), e.getLocation().getX()),
                e.getCreatedAt() == null ? null : e.getCreatedAt().toString(),
                e.getUpdatedAt() == null ? null : e.getUpdatedAt().toString(),
                ownerName,
                ownerReliabilityTemp,
                ownerProfileImageUrl
        );
    }
}