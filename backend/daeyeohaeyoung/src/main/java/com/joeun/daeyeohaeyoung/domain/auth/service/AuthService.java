package com.joeun.daeyeohaeyoung.domain.auth.service;

import com.joeun.daeyeohaeyoung.domain.auth.dto.AccessTokenResponse;
import com.joeun.daeyeohaeyoung.domain.auth.repository.BlackListRepository;
import com.joeun.daeyeohaeyoung.domain.auth.repository.RefreshTokenRepository;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import com.joeun.daeyeohaeyoung.infra.jwt.JwtProvider;
import com.joeun.daeyeohaeyoung.infra.jwt.JwtToken;
import io.jsonwebtoken.Claims;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Date;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final BlackListRepository blackListService;
    private final JwtProvider jwtProvider;
    private final RefreshTokenRepository refreshTokenRepository;
    private  final UserRepository userRepository;

    public void logoutUser(String accessToken, String refreshToken) {
        Claims claims = jwtProvider.getClaims(jwtProvider.resolveToken(accessToken));
        Date expiration = claims.getExpiration();

        Instant now = Instant.now();
        Instant expInstant = expiration.toInstant();
        Duration secondsUntilExpiry = Duration.between(now, expInstant);
        if (secondsUntilExpiry.getSeconds() > 0) {
            blackListService.addToBlackList(accessToken, secondsUntilExpiry);
        }
        if(!refreshToken.isEmpty()) {
            refreshTokenRepository.deleteByRefreshToken(refreshToken);
        }
    }

    public AccessTokenResponse refreshAccessToken(String refreshToken) {
        if (!jwtProvider.validateToken(refreshToken)) {
            refreshTokenRepository.deleteByRefreshToken(refreshToken);
            throw new RuntimeException("Refresh token expired");
        }

        Long userId = refreshTokenRepository.findByRefreshToken(refreshToken);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));;

        String accessToken = jwtProvider.provideTokens(
                String.valueOf(user.getId()),
                user.getRole()
        ).accessToken();

        return AccessTokenResponse.builder()
                .accessToken(accessToken)
                .build();
    }

    public JwtToken loginUser(@Valid Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        JwtToken tokens = jwtProvider.provideTokens(String.valueOf(user.getId()), user.getRole());

        return tokens;
    }
}
