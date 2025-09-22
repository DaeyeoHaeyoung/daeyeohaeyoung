package com.joeun.daeyeohaeyoung.domain.rental.dto;

import java.time.LocalDateTime;

/** 아이템 + 대여기간(시작/반납예정일) */
public record ItemWithRentalDatesDto(
        Long itemId,
        String title,
        String name,
        String imageKey,
        Long dailyRentAmount,
        Long damageCompAmount,
        Long lateFeeAmt,
        LocalDateTime startAt,
        LocalDateTime dueAt
) {}