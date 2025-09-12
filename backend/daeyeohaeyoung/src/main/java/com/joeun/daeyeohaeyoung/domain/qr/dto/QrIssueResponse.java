package com.joeun.daeyeohaeyoung.domain.qr.dto;

import java.time.Instant;

public record QrIssueResponse(
        Long qrId,
        String jti,
        String qrUrl,
        Instant expiresAt
) {}
