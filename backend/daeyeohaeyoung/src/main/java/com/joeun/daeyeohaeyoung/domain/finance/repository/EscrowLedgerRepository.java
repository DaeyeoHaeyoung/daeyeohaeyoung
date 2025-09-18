package com.joeun.daeyeohaeyoung.domain.finance.repository;

import com.joeun.daeyeohaeyoung.domain.finance.entity.EscrowLedger;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EscrowLedgerRepository extends JpaRepository<EscrowLedger, Long> {
  List<EscrowLedger> findByPaymentIdOrderByCreatedAtAsc(Long paymentId);
  List<EscrowLedger> findByUniversityIdAndOrganizationIdOrderByCreatedAtDesc(Long universityId, Long organizationId);
  boolean existsByInstitutionTransactionUniqueNo(String institutionTransactionUniqueNo);
}