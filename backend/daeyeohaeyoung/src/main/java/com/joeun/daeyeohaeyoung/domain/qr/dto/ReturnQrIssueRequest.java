package com.joeun.daeyeohaeyoung.domain.qr.dto;

import jakarta.validation.constraints.NotNull;

public record ReturnQrIssueRequest(
        @NotNull Long itemId
) {}