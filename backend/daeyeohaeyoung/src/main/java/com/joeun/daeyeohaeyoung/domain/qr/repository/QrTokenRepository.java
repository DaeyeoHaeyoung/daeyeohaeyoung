package com.joeun.daeyeohaeyoung.domain.qr.repository;

import com.joeun.daeyeohaeyoung.domain.qr.entity.QrAct;
import com.joeun.daeyeohaeyoung.domain.qr.entity.QrToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Optional;

public interface QrTokenRepository extends JpaRepository<QrToken, Long> {
    Optional<QrToken> findByJti(String jti);

    long countByItemIdAndActAndConsumedAtIsNullAndExpiresAtAfter(
            Long itemId, QrAct act, Instant now
    );
}