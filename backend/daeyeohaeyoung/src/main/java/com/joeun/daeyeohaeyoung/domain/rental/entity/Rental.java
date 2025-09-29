package com.joeun.daeyeohaeyoung.domain.rental.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import software.amazon.awssdk.services.s3.endpoints.internal.Value;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "rentals",
        indexes = {
                @Index(name = "idx_rentals_item", columnList = "item_id"),
                @Index(name = "idx_rentals_seller", columnList = "seller_id"),
                @Index(name = "idx_rentals_renter", columnList = "renter_id"),
                @Index(name = "idx_rentals_status", columnList = "status")
        }
)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder(toBuilder = true)
@EntityListeners(AuditingEntityListener.class)
public class Rental {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "item_id", nullable = false)
    private Long itemId;

    @Column(name = "seller_id", nullable = false)
    private Long sellerId;

    @Column(name = "renter_id", nullable = true)
    private Long renterId;

    @Column(name = "start_at")
    private LocalDateTime startAt;        // 대여 시작시각(서명 확정 시 세팅)

    @Column(name = "due_at", nullable = false)
    private LocalDateTime dueAt;          // 반납 예정일시

    @Column(name = "late_fee_amt", nullable = false)
    private Long lateFeeAmt;              // 일자 기준 연체료(스냅샷)

    @Column(name = "daily_rent_amount", nullable = false)
    private Long dailyRentAmount;         // 일일 대여료(스냅샷)

    @Column(name = "total_rent_amount", nullable = false)
    private Long totalRentAmount;         // 총 대여료(계약 확정 시 계산)

    @Column(name = "damage_comp_amount", nullable = false)
    private Long damageCompAmount;        // 파손 보상액(스냅샷)

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private RentalStatus status;          // PENDING_SIGN/ACTIVE/RETURNED/CANCELED/EXPIRED

    @CreatedDate
    @Column(name = "created_at", updatable = false, nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "qr_jti", length = 64)
    private String qrJti; //QR 토큰의 JTI를 스냅샷용으로 저장

    /** 전자서명 완료 → 대여 활성화 */
    public void activate(LocalDateTime startAt, long totalRentAmount) {
        this.startAt = startAt;
        this.totalRentAmount = totalRentAmount;
        this.status = RentalStatus.ACTIVE;
    }

    /** 반납 완료 */
    public void markReturned() {
        this.status = RentalStatus.RETURNED;
    }

    /** 만료 */
    public void expire() {
        this.status = RentalStatus.EXPIRED;
    }

    /** 취소 */
    public void cancel() {
        this.status = RentalStatus.CANCELED;
    }

    @PrePersist
    void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null) this.status = RentalStatus.PENDING_SIGN;
        if (this.totalRentAmount == null) this.totalRentAmount = 0L;
    }

    public void setStartAt(LocalDateTime startAt) {
        this.startAt = startAt;
    }
    public void setTotalRentAmount(Long totalRentAmount) {
        this.totalRentAmount = totalRentAmount;
    }
    public void setStatus(RentalStatus status) {
        this.status = status;
    }

    public void setRenterId(Long userId) {
        this.renterId = userId;
    }
}
