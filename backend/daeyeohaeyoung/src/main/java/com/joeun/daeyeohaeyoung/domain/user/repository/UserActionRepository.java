package com.joeun.daeyeohaeyoung.domain.user.repository;

import com.joeun.daeyeohaeyoung.domain.user.entity.UserAction;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserActionRepository extends JpaRepository<UserAction, Long> {
}
