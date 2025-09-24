package com.joeun.daeyeohaeyoung.domain.itemReturn.dto;

import java.time.LocalDateTime;

public record ReturnConfirmResponse(
        Long returnId,
        Long rentalId,
        Long itemId,
        Long returnQrId,
        LocalDateTime returnedAt,
        Long lateFeeTotal
) {}