package com.joeun.daeyeohaeyoung.domain.auth.repository;

import com.joeun.daeyeohaeyoung.domain.auth.entity.UserOAuth;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserOAuthRepository extends JpaRepository<UserOAuth, Long> {
}
