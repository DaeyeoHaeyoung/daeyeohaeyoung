package com.joeun.daeyeohaeyoung.domain.user.repository;

import com.joeun.daeyeohaeyoung.domain.user.entity.UserReliability;
import java.math.BigDecimal;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface UserReliabilityRepository extends JpaRepository<UserReliability, Long> {

  Optional<UserReliability> findByUser_Id(Long userId);

  @Modifying(clearAutomatically = true, flushAutomatically = true)
  @Query(value = """
      UPDATE user_reliability
         SET reliability_temp = LEAST(:maxTemp,
                                 GREATEST(:minTemp,
                                   ROUND(reliability_temp + :delta, 1)))
       WHERE user_id = :userId
      """, nativeQuery = true)
  int adjustTemp(@Param("userId") Long userId,
      @Param("delta") BigDecimal delta,
      @Param("minTemp") BigDecimal minTemp,
      @Param("maxTemp") BigDecimal maxTemp);

  @Modifying(clearAutomatically = true, flushAutomatically = true)
  @Query(value = "UPDATE user_reliability SET rental_count = rental_count + 1 WHERE user_id = :userId", nativeQuery = true)
  int incRentalCount(@Param("userId") Long userId);

  @Modifying(clearAutomatically = true, flushAutomatically = true)
  @Query(value = "UPDATE user_reliability SET lend_count = lend_count + 1 WHERE user_id = :userId", nativeQuery = true)
  int incLendCount(@Param("userId") Long userId);

  @Modifying(clearAutomatically = true, flushAutomatically = true)
  @Query(value = "UPDATE user_reliability SET late_count = late_count + 1 WHERE user_id = :userId", nativeQuery = true)
  int incLateCount(@Param("userId") Long userId);

  @Query("select ur.reliabilityTemp from UserReliability ur where ur.user.id = :userId")
  Optional<BigDecimal> findReliabilityTempByUserId(@Param("userId") Long userId);
}
