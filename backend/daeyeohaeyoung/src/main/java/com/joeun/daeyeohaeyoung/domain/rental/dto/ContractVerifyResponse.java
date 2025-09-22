package com.joeun.daeyeohaeyoung.domain.rental.dto;

public record ContractVerifyResponse(
        String payloadHash,
        boolean renterSigValid,
        boolean sellerSigValid,
        boolean serverSigValid,
        boolean imageMetaValid
) {}