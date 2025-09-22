package com.joeun.daeyeohaeyoung.domain.rental.dto;

import com.joeun.daeyeohaeyoung.domain.rental.contract.RentalContractPayload;

public record ContractPayloadResponse(
        String canonicalJson,         // JCS 정규화된 JSON
        String payloadHashSha256,     // SHA-256 해시(hex)
        RentalContractPayload payload // 원본 DTO (검증/프론트 디버깅용)
) {}
