package com.joeun.daeyeohaeyoung.domain.user.service;

import com.joeun.daeyeohaeyoung.domain.auth.repository.UserOAuthRepository;
import com.joeun.daeyeohaeyoung.domain.user.dto.RegistUserTempDto;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserTempRedisRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UserOAuthRepository userOAuthRepository;
    private final UserTempRedisRepository userTempRedisRepository;

    @Transactional(readOnly = true)
    public Optional<User> findById(Long userId) {
        return userRepository.findById(userId);
    }

    @Transactional
    public void createTempUser(RegistUserTempDto dto) {
        if (userOAuthRepository.findWithUserBySubAndProvider(dto.sub(), dto.provider()).isPresent()) {
            throw new IllegalStateException("User already exists");
        }

        userTempRedisRepository.save(dto.sub(), dto);
    }
}
