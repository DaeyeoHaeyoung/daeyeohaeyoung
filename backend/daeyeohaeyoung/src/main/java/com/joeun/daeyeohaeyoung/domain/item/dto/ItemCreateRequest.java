package com.joeun.daeyeohaeyoung.domain.item.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

@Schema(description = "아이템 등록 요청")
public record ItemCreateRequest(
        @NotBlank String title,
        @NotBlank String name,
        String description,
        @NotNull @PositiveOrZero Long dailyRentAmount,
        @NotNull @PositiveOrZero Long damageCompAmount,
        @NotNull @PositiveOrZero Long lateFeeAmt,
        String imageKey,
        @NotNull Location location,
        @NotNull Integer maxRentalDays
) {}