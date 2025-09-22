package com.joeun.daeyeohaeyoung.domain.finance.repository;

import com.joeun.daeyeohaeyoung.domain.finance.entity.ActiveRentalView;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ActiveRentalViewRepository extends JpaRepository<ActiveRentalView, Long> {

  List<ActiveRentalView> findAll();

  @Query("""
  select v from ActiveRentalView v
  where v.nextReleaseAt is not null
    and v.nextReleaseAt <= :now
    and v.postedBalance > 0
  order by v.nextReleaseAt asc
""")
  List<ActiveRentalView> findDueForRelease(@Param("now") LocalDateTime now);

}
