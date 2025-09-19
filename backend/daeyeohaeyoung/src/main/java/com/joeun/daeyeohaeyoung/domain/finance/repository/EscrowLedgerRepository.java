package com.joeun.daeyeohaeyoung.domain.finance.repository;

import com.joeun.daeyeohaeyoung.domain.finance.entity.EscrowLedger;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.EscrowTxnType;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.LedgerStatus;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EscrowLedgerRepository extends JpaRepository<EscrowLedger, Long> {

  // 대여 단위 히스토리 조회
  List<EscrowLedger> findByRentalIdOrderByCreatedAtAsc(Long rentalId);

  // 배치용: 정산 스케줄 픽업 (예: RELEASE/PENDING 중, 시각 도래)
  List<EscrowLedger> findTop100ByTxnTypeAndStatusAndScheduledReleaseAtLessThanEqualOrderByScheduledReleaseAtAsc(
      EscrowTxnType txnType, LedgerStatus status, Instant now
  );

  boolean existsByRentalIdAndTxnType(Long rentalId, EscrowTxnType escrowTxnType);
}