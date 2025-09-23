package com.joeun.daeyeohaeyoung.domain.rental.dto;

/** 아이템 기본 카드(날짜 없음) */
public record ItemBriefDto(
        Long itemId,
        String title,
        String name,
        String imageKey,
        Long dailyRentAmount,
        Long damageCompAmount,
        Long lateFeeAmt
) {}