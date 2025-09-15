package com.joeun.daeyeohaeyoung.domain.finance.repository;

import com.joeun.daeyeohaeyoung.domain.finance.entity.IdempotencyRecord;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IdempotencyRecordRepository extends JpaRepository<IdempotencyRecord, Long> {
  Optional<IdempotencyRecord> findByEndpointAndIdemKey(String endpoint, String idemKey);
  boolean existsByEndpointAndIdemKey(String endpoint, String idemKey);
}