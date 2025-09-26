package com.joeun.daeyeohaeyoung.global.common.event;

import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor
public class ItemCreateEvent implements KafkaEvent{
    private Long id;
    private Long ownerId;
    private String title;
    private String name;
    private String description;
    private Long dailyRentAmount;
    private Long damageCompAmount;
    private Long lateFeeAmt;
    private String imageKey;
    private Double latitude;
    private Double longitude;
    private ItemStatus itemStatus;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Integer maxRentalDays;

    @Builder
    public ItemCreateEvent(Long id, Long ownerId, String title, String name, String description, Long dailyRentAmount, Long damageCompAmount, Long lateFeeAmt, String imageKey, Double latitude, Double longitude, ItemStatus itemStatus, LocalDateTime createdAt, LocalDateTime updatedAt, Integer maxRentalDays) {
        this.id = id;
        this.ownerId = ownerId;
        this.title = title;
        this.name = name;
        this.description = description;
        this.dailyRentAmount = dailyRentAmount;
        this.damageCompAmount = damageCompAmount;
        this.lateFeeAmt = lateFeeAmt;
        this.imageKey = imageKey;
        this.latitude = latitude;
        this.longitude = longitude;
        this.itemStatus = itemStatus;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.maxRentalDays = maxRentalDays;
    }

    @Override
    public String getEventType() {
        return EventType.ITEM_CREATE.name();
    }
}
