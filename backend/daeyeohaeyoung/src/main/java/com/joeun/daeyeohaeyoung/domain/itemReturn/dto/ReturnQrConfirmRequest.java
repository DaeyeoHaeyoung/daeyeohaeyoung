package com.joeun.daeyeohaeyoung.domain.itemReturn.dto;

import jakarta.validation.constraints.NotBlank;

public record ReturnQrConfirmRequest(
        @NotBlank String token // QR 딥링크에서 받은 opaque 토큰 원문
) {}