package com.joeun.daeyeohaeyoung.domain.rental.dto;

public record PickupScanResponse(
        Long rentalId,
        Long itemId,
        Long sellerId,
        Long renterId,
        String status,                // PENDING_SIGN
        String dueAt,                 // ISO-8601
        Long dailyRentAmount,
        Long lateFeeAmt,
        Long damageCompAmount,
        // 서명 업로드 presigned (즉시 업로드 가능)
        String signUploadKey,
        String signUploadUrl
) {}

