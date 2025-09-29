package com.joeun.daeyeohaeyoung.domain.crypto.repository;

import com.joeun.daeyeohaeyoung.domain.crypto.entity.KeyStatus;
import com.joeun.daeyeohaeyoung.domain.crypto.entity.UserPublicKey;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserPublicKeyRepository extends JpaRepository<UserPublicKey, Long> {
    Optional<UserPublicKey> findByUserIdAndKid(Long userId, String kid);
    Optional<UserPublicKey> findByUserIdAndFingerprintSha256(Long userId, String fingerprint);
    List<UserPublicKey> findAllByUserIdAndStatus(Long userId, KeyStatus status);
}