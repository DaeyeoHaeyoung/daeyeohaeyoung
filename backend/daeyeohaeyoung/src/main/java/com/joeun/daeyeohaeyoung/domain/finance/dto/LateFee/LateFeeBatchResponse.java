package com.joeun.daeyeohaeyoung.domain.finance.dto.LateFee;

import java.time.LocalDateTime;
import java.util.List;

public record LateFeeBatchResponse(
    LocalDateTime executedAt,
    int processed, int posted, int failed, int skipped,
    List<LateFeeItemResult> results
) {}