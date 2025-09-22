package com.joeun.daeyeohaeyoung.domain.finance.repository;

import com.joeun.daeyeohaeyoung.domain.finance.entity.EscrowLedger;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.EscrowTxnType;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.LedgerStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EscrowLedgerRepository extends JpaRepository<EscrowLedger, Long> {

  // 대여 단위 히스토리 조회
  List<EscrowLedger> findByRentalIdOrderByCreatedAtAsc(Long rentalId);

  // 배치용: 정산 스케줄 픽업 (예: RELEASE/PENDING 중, 시각 도래)
  List<EscrowLedger> findTop100ByTxnTypeAndStatusAndScheduledReleaseAtLessThanEqualOrderByScheduledReleaseAtAsc(
      EscrowTxnType txnType, LedgerStatus status, Instant now
  );

  boolean existsByRentalIdAndTxnType(Long rentalId, EscrowTxnType escrowTxnType);

  boolean existsByRentalIdAndTxnTypeAndStatus(Long rentalId, EscrowTxnType escrowTxnType, LedgerStatus ledgerStatus);

  @Query("""
      select sum(
        case
          when e.txnType in ('HOLD','LATE') and e.status='POSTED' then e.amountWon
          when e.txnType in ('RELEASE','REFUND') and e.status='POSTED' then -e.amountWon
          else 0
        end
      )
      from EscrowLedger e
      where e.rentalId = :rentalId
    """)
  Optional<Long> calcPostedBalance(@Param("rentalId") Long rentalId);

  @Query("""
    SELECT COALESCE(SUM(el.amountWon), 0)
    FROM EscrowLedger el
    WHERE el.rentalId = :rentalId
      AND el.txnType  = :txnType
      AND el.status   = :status
  """)
  Long sumPostedLateAmount(
      @Param("rentalId") Long rentalId,
      @Param("txnType") EscrowTxnType txnType,
      @Param("status")  LedgerStatus status
  );
}