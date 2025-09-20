package com.joeun.daeyeohaeyoung.domain.rental.contract;

import com.joeun.daeyeohaeyoung.domain.crypto.util.CryptoJsonCanonicalizer;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ContractSnapshotService {
    private final CryptoJsonCanonicalizer canonicalizer;

    public RentalContractPayload buildPayload(
            Long rentalId, Long itemId, Long sellerId, Long renterId,
            String status, LocalDateTime startAt, LocalDateTime dueAt,
            long dailyAmt, Long totalAmt, long lateFeeAmt, long damageCompAmt,
            String termsVersion, RentalContractPayload.ImageMeta imageMeta,
            Map<String, Object> meta
    ) {
        return new RentalContractPayload(
                rentalId, itemId, sellerId, renterId,
                status, startAt, dueAt, dailyAmt, totalAmt, lateFeeAmt, damageCompAmt,
                "KRW", termsVersion, imageMeta, meta
        );
    }
    public String toCanonicalJson(RentalContractPayload payload) {
        return canonicalizer.canonicalize(payload);
    }
    public String toPayloadHash(String canonicalJson) {
        return canonicalizer.sha256Hex(canonicalJson);
    }
}
