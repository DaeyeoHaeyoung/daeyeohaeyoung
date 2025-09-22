package com.joeun.daeyeohaeyoung.domain.rental.repository;

import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RentalRepository extends JpaRepository<Rental, Long> {


  @Query("""
    SELECT r
    FROM Rental r
    WHERE r.status = com.joeun.daeyeohaeyoung.domain.rental.entity.RentalStatus.ACTIVE
      AND r.dueAt < :startOfToday 
      AND r.lateFeeAmt > 0
  """)
  List<Rental> findOverdueRentalsByDay(@Param("startOfToday") LocalDateTime startOfToday);

}