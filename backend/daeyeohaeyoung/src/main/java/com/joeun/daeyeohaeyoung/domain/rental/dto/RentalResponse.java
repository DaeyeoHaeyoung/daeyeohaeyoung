package com.joeun.daeyeohaeyoung.domain.rental.dto;

import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import lombok.Builder;

import java.time.LocalDateTime;

/**
 * 대여 상세 응답 DTO
 */
@Builder
public record RentalResponse(
        Long rentalId,
        Long itemId,
        Long sellerId,
        Long renterId,
        String status,
        LocalDateTime startAt,
        LocalDateTime dueAt,
        Long dailyRentAmount,
        Long totalRentAmount,
        Long lateFeeAmt,
        Long damageCompAmount
) {
    public static RentalResponse from(Rental r) {
        return RentalResponse.builder()
                .rentalId(r.getId())
                .itemId(r.getItemId())
                .sellerId(r.getSellerId())
                .renterId(r.getRenterId())
                .status(r.getStatus().name())
                .startAt(r.getStartAt())
                .dueAt(r.getDueAt())
                .dailyRentAmount(r.getDailyRentAmount())
                .totalRentAmount(r.getTotalRentAmount())
                .lateFeeAmt(r.getLateFeeAmt())
                .damageCompAmount(r.getDamageCompAmount())
                .build();
    }


    public static RentalResponse from(Rental r, Item item) {
        return from(r);
    }
}
