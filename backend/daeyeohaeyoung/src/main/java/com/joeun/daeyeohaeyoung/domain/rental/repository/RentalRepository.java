package com.joeun.daeyeohaeyoung.domain.rental.repository;

import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface RentalRepository extends JpaRepository<Rental, Long> {

    // 대여 건을 비관적 락(PESSIMISTIC_WRITE)으로 조회
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Rental r where r.id = :id")
    Optional<Rental> findByIdForUpdate(@Param("id") Long id);
}
