package com.joeun.daeyeohaeyoung.domain.finance.entity;

import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.EscrowPurpose;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.EscrowTxnType;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.LedgerStatus;
import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
    name = "escrow_ledger",
    indexes = {
        @Index(name = "idx_ledger_payment", columnList = "paymentId"),
        @Index(name = "idx_ledger_tenant", columnList = "universityId, organizationId"),
        @Index(name = "idx_ledger_external_txn", columnList = "institutionTransactionUniqueNo"),
        @Index(name = "idx_ledger_created_at", columnList = "createdAt")
    }
)
public class EscrowLedger extends BaseTimeEntity {

  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  /** 결제/대여 흐름 연결(필요 시만 사용) */
  private Long paymentId;
  private Long rentalId;

  /** 테넌트/행위자 */
  private Long universityId;
  private Long organizationId;
  private Long actorUserId; // SYSTEM 또는 사용자 ID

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

  /** 금액(원 단위, 음수 사용 안 하고 의미는 txnType으로 구분 권장) */
  @Column(nullable = false)
  private Long amountWon;

  /** 감사 메모 */
  @Column(length = 300)
  private String note;

  /** 요청 멱등키(클라이언트 헤더) */
  @Column(length = 64)
  private String idemKey;

  /** 외부(SSAFY) 거래번호 */
  @Column(length = 64)
  private String institutionTransactionUniqueNo;

  /** 동일 워크플로우 묶기(선택) */
  @Column(length = 64)
  private String correlationId;
}