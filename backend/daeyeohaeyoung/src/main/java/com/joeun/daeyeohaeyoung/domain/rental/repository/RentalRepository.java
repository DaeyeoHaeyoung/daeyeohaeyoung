package com.joeun.daeyeohaeyoung.domain.rental.repository;

import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RentalRepository extends JpaRepository<Rental, Long> {}