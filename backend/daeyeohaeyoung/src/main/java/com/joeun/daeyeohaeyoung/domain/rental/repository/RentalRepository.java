package com.joeun.daeyeohaeyoung.domain.rental.repository;

import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import com.joeun.daeyeohaeyoung.domain.rental.entity.RentalStatus;
import org.apache.catalina.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RentalRepository extends JpaRepository<Rental, Long> {
    Optional<Rental> findByIdAndStatus(Long id, RentalStatus status);
    boolean existsByItemAndStatusIn(Item item, List<RentalStatus> statuses);
    List<Rental> findByRenter(User renter);
    List<Rental> findBySeller(User seller);
}
