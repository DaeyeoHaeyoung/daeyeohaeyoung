package com.joeun.daeyeohaeyoung.domain.finance.dto.Release;

import java.time.LocalDateTime;
import java.util.List;

public record ReleaseBatchResponse(
    LocalDateTime asOf,
    List<ReleaseItemResult> results
) {}