package com.joeun.daeyeohaeyoung.domain.auth.service;

import com.joeun.daeyeohaeyoung.domain.auth.entity.OAuthProvider;
import com.joeun.daeyeohaeyoung.domain.auth.entity.UserOAuth;
import com.joeun.daeyeohaeyoung.domain.auth.repository.UserOAuthRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserOAuthService {

    private final UserOAuthRepository userOAuthRepository;

    public Optional<UserOAuth> findWithUserBySubAndProvider(String sub, OAuthProvider provider) {
        return userOAuthRepository.findWithUserBySubAndProvider(sub, provider);
    }
}
