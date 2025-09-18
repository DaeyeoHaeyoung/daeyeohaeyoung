package com.joeun.daeyeohaeyoung.domain.qr.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDateTime;

public record PickupQrIssueRequest(
        @NotNull Long itemId,
        @NotNull @Future LocalDateTime proposedDueAt,
        @Min(30) int ttlSeconds // 2~3분 권장
) {}