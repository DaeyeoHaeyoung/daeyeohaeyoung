package com.joeun.daeyeohaeyoung.domain.rental.dto;

import java.time.LocalDateTime;

public record SellerDraftResponse(
        Long rentalId,
        String qrUrl,
        LocalDateTime expiresAt
) {}
