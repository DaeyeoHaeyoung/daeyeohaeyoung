package com.joeun.daeyeohaeyoung.domain.itemReturn.repository;

import com.joeun.daeyeohaeyoung.domain.itemReturn.entity.Return;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ReturnRepository extends JpaRepository<Return, Long> {
    Optional<Return> findByRentalId(Long rentalId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Return r where r.rentalId = :rentalId")
    Optional<Return> findByRentalIdForUpdate(@Param("rentalId") Long rentalId);
}