package com.joeun.daeyeohaeyoung.domain.finance.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.time.LocalDateTime;
import lombok.Getter;
import org.hibernate.annotations.Subselect;
import org.hibernate.annotations.Immutable;
@Getter
@Entity
@Immutable
@org.hibernate.annotations.Synchronize("escrow_ledger")
@Subselect("""
  SELECT
    l.rental_id AS rental_id,
    MIN(CASE
          WHEN l.scheduled_release_at IS NOT NULL
          THEN l.scheduled_release_at
        END)                                  AS next_release_at,
    MAX(l.created_at)                         AS last_event_at,
    SUM(CASE
          WHEN l.txn_type IN ('HOLD','LATE')      AND l.status='POSTED' THEN l.amount_won
          WHEN l.txn_type IN ('RELEASE','REFUND') AND l.status='POSTED' THEN -l.amount_won
          ELSE 0
        END)                                  AS posted_balance,
    SUM(CASE WHEN l.status='PENDING' THEN 1 ELSE 0 END) AS pending_cnt
  FROM escrow_ledger l
  GROUP BY l.rental_id
  HAVING posted_balance > 0 OR pending_cnt > 0
""")
public class ActiveRentalView {

  @Id
  @Column(name = "rental_id")
  private Long rentalId;

  @Column(name = "next_release_at")
  private java.time.LocalDateTime nextReleaseAt;

  @Column(name = "last_event_at")
  private java.time.LocalDateTime lastEventAt;

  @Column(name = "posted_balance")
  private Long postedBalance;

  @Column(name = "pending_cnt")
  private Long pendingCnt;

  protected ActiveRentalView() {}
}
