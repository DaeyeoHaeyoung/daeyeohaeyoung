package com.joeun.daeyeohaeyoung.domain.qr.dto;

import java.time.Instant;
import java.time.LocalDateTime;

public record QrIssueResponse(
        Long qrId,
        String jti,
        String qrUrl,
        LocalDateTime expiresAt
) {}
