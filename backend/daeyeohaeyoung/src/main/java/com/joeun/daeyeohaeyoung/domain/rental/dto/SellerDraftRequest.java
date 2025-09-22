package com.joeun.daeyeohaeyoung.domain.rental.dto;

import java.time.LocalDateTime;

public record SellerDraftRequest(
        Long itemId,
        LocalDateTime dueAt,            // UTC 권장
        Long dailyRentAmount,
        Long lateFeeAmt,
        Long damageCompAmount,

        String kid,               // 판매자 공개키 식별자
        String payloadHash,       // 정규화 JSON 해시(선택: 서버 재계산과 비교)
        String userSigB64u,       // 판매자 서명(Base64URL)
        String imageKey           // 판매자 손서명 이미지 키(선택)
) {}