package com.joeun.daeyeohaeyoung.domain.auth.repository;

import com.joeun.daeyeohaeyoung.domain.auth.entity.OAuthProvider;
import com.joeun.daeyeohaeyoung.domain.auth.entity.UserOAuth;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserOAuthRepository extends JpaRepository<UserOAuth, Long> {
    Optional<UserOAuth> findWithUserBySubAndProvider(String sub, OAuthProvider provider);
}
