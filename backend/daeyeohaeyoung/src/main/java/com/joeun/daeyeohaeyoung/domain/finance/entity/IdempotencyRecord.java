package com.joeun.daeyeohaeyoung.domain.finance.entity;

import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.IdemStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
    name = "idempotency_record",
    uniqueConstraints = @UniqueConstraint(name = "uk_endpoint_idem_key", columnNames = {"endpoint", "idemKey"}),
    indexes = {
        @Index(name = "idx_idem_endpoint", columnList = "endpoint"),
        @Index(name = "idx_idem_expires_at", columnList = "expiresAt")
    }
)
public class IdempotencyRecord extends BaseTimeEntity {

  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  /** 클라이언트가 보낸 Idempotency-Key (UUID 등) */
  @Column(nullable = false, length = 64)
  private String idemKey;

  /** 엔드포인트 식별(예: POST /payments/hold) */
  @Column(nullable = false, length = 120)
  private String endpoint;

  /** HTTP 메서드 참고용 */
  @Column(nullable = false, length = 10)
  private String httpMethod;

  /** 요청 본문 핵심 파라미터 해시(SHA-256 등) */
  @Column(nullable = false, length = 64)
  private String requestHash;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 16)
  private IdemStatus status;

  /** 최초 성공 응답(마스킹/요약 가능) */
  @Lob
  @Column(columnDefinition = "json")
  private String responseBody;

  @Column(length = 64)
  private String responseCode;

  @Column(length = 200)
  private String responseMessage;

  /** 외부(SSAFY) 거래번호 매핑 */
  @Column(length = 64)
  private String institutionTransactionUniqueNo;

  /** 만료 정책(예: 생성 후 24h) */
  @Column(nullable = false)
  private Instant expiresAt;

  /** 동시 업데이트 보호 */
  @Version
  private Long version;

  /** 선점 플래그(획득 성공 시 true) — 단순 불린으로 MVP 처리 */
  @Column(nullable = false)
  private boolean locked;
}