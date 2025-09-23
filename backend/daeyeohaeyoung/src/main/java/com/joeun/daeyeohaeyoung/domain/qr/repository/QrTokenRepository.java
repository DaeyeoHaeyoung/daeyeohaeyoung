package com.joeun.daeyeohaeyoung.domain.qr.repository;

import com.joeun.daeyeohaeyoung.domain.qr.entity.QrAct;
import com.joeun.daeyeohaeyoung.domain.qr.entity.QrToken;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface QrTokenRepository extends JpaRepository<QrToken, Long> {
    Optional<QrToken> findByJti(String jti);

    long countByItemIdAndActAndConsumedAtIsNullAndExpiresAtAfter(
            Long itemId, QrAct act, Instant now
    );
    Optional<QrToken> findByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select q from QrToken q where q.tokenHash=:hash")
    Optional<QrToken> findByHashForUpdate(@Param("hash") String hash);

    @Modifying
    @Query("""
           update QrToken q 
              set q.expiresAt = CURRENT_TIMESTAMP
            where q.rentalId = :rentalId 
              and q.act = com.joeun.daeyeohaeyoung.domain.qr.entity.QrAct.RETURN
              and q.consumedAt is null 
              and q.expiresAt > CURRENT_TIMESTAMP
           """)
    int expireActiveReturnTokens(@Param("rentalId") Long rentalId);


    //RETURN 토큰 조회/잠금 & 소모 처리
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        select q from QrToken q
         where q.tokenHash = :tokenHash
           and q.act = com.joeun.daeyeohaeyoung.domain.qr.entity.QrAct.RETURN
    """)
    Optional<QrToken> findReturnByHashForUpdate(@Param("tokenHash") String tokenHash);

    @Modifying
    @Query("""
        update QrToken q
           set q.consumedAt = CURRENT_TIMESTAMP
         where q.id = :qrId
           and q.consumedAt is null
    """)
    int markConsumed(@Param("qrId") Long qrId);
}