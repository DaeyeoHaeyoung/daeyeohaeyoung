package com.joeun.daeyeohaeyoung.domain.user.repository;

import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {
    boolean existsByEmail(String email);
}
