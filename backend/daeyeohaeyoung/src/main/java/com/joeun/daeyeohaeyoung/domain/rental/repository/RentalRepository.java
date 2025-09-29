package com.joeun.daeyeohaeyoung.domain.rental.repository;

import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import com.joeun.daeyeohaeyoung.domain.rental.entity.RentalStatus;
import java.time.LocalDateTime;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface RentalRepository extends JpaRepository<Rental, Long> {


  @Query("""
    SELECT r
    FROM Rental r
    WHERE r.status = com.joeun.daeyeohaeyoung.domain.rental.entity.RentalStatus.ACTIVE
      AND r.dueAt < :startOfToday 
      AND r.lateFeeAmt > 0
  """)
  List<Rental> findOverdueRentalsByDay(@Param("startOfToday") LocalDateTime startOfToday);

  // 대여 건을 비관적 락(PESSIMISTIC_WRITE)으로 조회
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select r from Rental r where r.id = :id")
  Optional<Rental> findByIdForUpdate(@Param("id") Long id);

  @Query("select r.sellerId from Rental r where r.id = :rentalId")
  Long findOwnerUserIdByRentalId(@Param("rentalId") Long rentalId);



    //목록 불러오기
    List<Rental> findByRenterIdAndStatusIn(Long renterId, Collection<RentalStatus> statuses);
    List<Rental> findBySellerIdAndStatus(Long sellerId, RentalStatus status);
    List<Rental> findBySellerIdAndStatusIn(Long sellerId, Collection<RentalStatus> statuses);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select r from Rental r where r.itemId = :itemId and r.status = com.joeun.daeyeohaeyoung.domain.rental.entity.RentalStatus.ACTIVE")
  Optional<Rental> findActiveByItemIdForUpdate(@Param("itemId") Long itemId);
}