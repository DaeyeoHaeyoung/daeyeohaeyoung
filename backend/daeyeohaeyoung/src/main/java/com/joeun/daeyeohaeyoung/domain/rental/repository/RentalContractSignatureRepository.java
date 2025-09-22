package com.joeun.daeyeohaeyoung.domain.rental.repository;

import com.joeun.daeyeohaeyoung.domain.crypto.entity.SignatureStatus;
import com.joeun.daeyeohaeyoung.domain.rental.entity.RentalContractSignature;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RentalContractSignatureRepository extends JpaRepository<RentalContractSignature, Long> {
    Optional<RentalContractSignature> findByRentalId(Long rentalId);
    Optional<RentalContractSignature> findByRentalIdAndStatus(Long rentalId, SignatureStatus status);
}
