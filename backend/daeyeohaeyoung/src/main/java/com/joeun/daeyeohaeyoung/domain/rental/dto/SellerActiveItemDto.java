package com.joeun.daeyeohaeyoung.domain.rental.dto;

import java.time.LocalDateTime;

/** 판매중 카드: 대여자 이름 포함 */
public record SellerActiveItemDto(
        Long itemId,
        String title,
        String name,
        String imageKey,
        Long dailyRentAmount,
        Long damageCompAmount,
        Long lateFeeAmt,
        LocalDateTime startAt,
        LocalDateTime dueAt,
        String renterName
) {}