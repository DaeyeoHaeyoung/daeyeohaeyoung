package com.joeun.daeyeohaeyoung.domain.rental.contract;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record RentalContractPayload(
        long rentalId,
        long itemId,
        long sellerId,
        long renterId,
        String status,                 // PENDING_SIGN/ACTIVE
        LocalDateTime startAt,               // 활성화 시 확정
        LocalDateTime dueAt,
        long dailyRentAmount,
        Long totalRentAmount,          // 활성화 시 계산
        long lateFeeAmt,
        long damageCompAmount,
        String currency,               // "KRW"
        String termsVersion,           // 약관 버전
        ImageMeta signImage,           // 서명 이미지 무결성
        Map<String, Object> meta       // 보조 메타(ip, ua, qrJti 등)
) {
    public record ImageMeta(
            String bucket,
            String key,
            String versionId,
            String checksumSHA256,
            Long size,
            String contentType
    ) {}
}