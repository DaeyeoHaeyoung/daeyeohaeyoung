package com.joeun.daeyeohaeyoung.domain.finance.entity;

import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.EscrowPurpose;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.EscrowTxnType;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.LedgerStatus;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@EntityListeners(AuditingEntityListener.class)
@Table(
    name = "escrow_ledger",
    indexes = {
        @Index(name = "idx_ledger_created_at", columnList = "createdAt"),
        @Index(name = "idx_ledger_sched", columnList = "scheduledReleaseAt,status,txnType")
    }
)
public class EscrowLedger {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  /** 대여 ID (연체/정산 등 흐름 연결용) */
  private Long rentalId;

  /** 용도(사용료/연체료 등) */
  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private EscrowPurpose purpose;

  /** 이벤트 유형(HOLD/LATE/RELEASE/REFUND) */
  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private EscrowTxnType txnType;

  /** 집행 상태(POSTED/PENDING/FAILED) */
  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private LedgerStatus status;

  /** 금액(원 단위, 음수 사용 금지 — 의미는 txnType으로 구분) */
  @Column(nullable = false)
  private Long amountWon;

  /* -------------------- 정산 스케줄/결과 -------------------- */

  /** 정산 예정 시각(결제일 + 정책 예: 3일, 컷오프 반영 후 스냅샷) */
  @Column
  private Instant scheduledReleaseAt;

  /** 실제 정산 성공 시각(배치 송금 성공 시 세팅) */
  @Column
  private Instant releasedAt;

  /** 실패 사유(정산/환불 등 집행 실패 시 기록) */
  @Column(length = 300)
  private String failureReason;

  /* -------------------- 생성/수정(감사) -------------------- */

  @CreatedDate
  @Column(nullable = false, updatable = false)
  private Instant createdAt;

  @LastModifiedDate
  @Column(nullable = false)
  private Instant updatedAt;
}