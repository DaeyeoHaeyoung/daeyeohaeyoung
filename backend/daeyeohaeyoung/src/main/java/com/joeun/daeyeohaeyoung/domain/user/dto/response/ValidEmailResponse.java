package com.joeun.daeyeohaeyoung.domain.user.dto.response;

import lombok.Builder;

public record ValidEmailResponse(
        Boolean result
) {
    @Builder
    public ValidEmailResponse(
            Boolean result
    ) {
        this.result = result;
    }
}
