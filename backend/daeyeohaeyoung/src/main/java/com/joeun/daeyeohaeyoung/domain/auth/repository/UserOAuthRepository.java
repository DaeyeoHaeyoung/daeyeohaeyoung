package com.joeun.daeyeohaeyoung.domain.auth.repository;

import com.joeun.daeyeohaeyoung.domain.auth.entity.OAuthProvider;
import com.joeun.daeyeohaeyoung.domain.auth.entity.UserOAuth;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserOAuthRepository extends JpaRepository<UserOAuth, Long> {

    @Query("SELECT uo FROM UserOAuth uo JOIN FETCH uo.user WHERE uo.sub = :sub AND uo.provider = :provider")
    Optional<UserOAuth> findWithUserBySubAndProvider(@Param("sub") String sub,
                                                     @Param("provider") OAuthProvider provider);
}
