package com.joeun.daeyeohaeyoung.domain.qr.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder(toBuilder = true)
@Entity
@Table(
        name = "qr_tokens",
        indexes = {
                @Index(name = "idx_qr_tokens_jti", columnList = "jti", unique = true),
                @Index(name = "idx_qr_tokens_item", columnList = "item_id"),
                @Index(name = "idx_qr_tokens_expires_at", columnList = "expires_at"),
                @Index(name = "idx_qr_tokens_rental", columnList = "rental_id")
        }
)
@EntityListeners(AuditingEntityListener.class)
public class QrToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** JWT ID (unique) */
    @Column(length = 64, nullable = false, unique = true)
    private String jti;

    /** PICKUP or RETURN */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private QrAct act;

    /** 토큰 본문 해시 (예: SHA-256 Base64Url) */
    @Column(name = "token_hash", nullable = false, length = 255)
    private String tokenHash;

    /** FK: items.id */
    @Column(name = "item_id", nullable = false)
    private Long itemId;

    /**제안된 반납일(픽업 QR일 때 사용) */
    @Column(name = "proposed_due_at")
    private LocalDateTime proposedDueAt;

    @Column(name = "ttl_seconds", nullable = false)
    private Integer ttlSeconds;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    //발급자 == 판매자
    @Column(name = "issued_by_user_id", nullable = false)
    private Long issuedByUserId;

    //qr발급시각
    @CreatedDate
    @Column(name = "issued_at", updatable = false)
    private LocalDateTime issuedAt;

    //스캔 시각
    @Column(name = "consumed_at")
    private LocalDateTime consumedAt;

    //대여자
    @Column(name = "consumed_by_user_id")
    private Long consumedByUserId;

    //연결된 렌탈 ID(확정 후)
    @Column(name = "rental_id")
    private Long rentalId;


    public boolean isExpired(LocalDateTime now) {
        return expiresAt != null && expiresAt.isBefore(now);
    }

    public boolean isConsumed() {
        return consumedAt != null;
    }

    public void markConsumed(Long userId, LocalDateTime at) {
        this.consumedByUserId = userId;
        this.consumedAt = at;
    }

    public void linkRental(Long rentalId) {
        this.rentalId = rentalId;
    }
    public void setConsumedAt(LocalDateTime consumedAt) {
        this.consumedAt = consumedAt;
    }
    public void setConsumedByUserId(Long consumedByUserId) {
        this.consumedByUserId = consumedByUserId;
    }
    public void setRentalId(Long rentalId) {
        this.rentalId = rentalId;
    }
}
