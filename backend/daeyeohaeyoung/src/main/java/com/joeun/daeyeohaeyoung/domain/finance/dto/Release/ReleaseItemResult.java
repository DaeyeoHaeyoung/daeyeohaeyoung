package com.joeun.daeyeohaeyoung.domain.finance.dto.Release;

import java.time.LocalDateTime;

public record ReleaseItemResult(
    Long rentalId,
    LocalDateTime scheduledReleaseAt,
    Long amount,
    String accountNo,
    String status,          // OK | SKIPPED | ERROR
    String providerCode,    // SSAFY responseCode (예: H0000, A1014 등)
    String providerMessage  // SSAFY responseMessage
) {}