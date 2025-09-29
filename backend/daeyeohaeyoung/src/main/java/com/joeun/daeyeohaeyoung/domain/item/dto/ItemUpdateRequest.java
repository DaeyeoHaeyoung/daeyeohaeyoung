package com.joeun.daeyeohaeyoung.domain.item.dto;


import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

@Schema(description = "아이템 수정 요청(부분 업데이트)")
public record ItemUpdateRequest(
        String title,
        String name,
        String description,
        @PositiveOrZero Long dailyRentAmount,
        @PositiveOrZero Long damageCompAmount,
        @PositiveOrZero Long lateFeeAmt,
        String imageKey,
        ItemStatus status, // AVAILABLE/HIDDEN/DELETED 등
        Location location,
        Integer maxRentalDays
) {}