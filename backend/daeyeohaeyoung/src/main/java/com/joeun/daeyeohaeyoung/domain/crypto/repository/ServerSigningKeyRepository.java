package com.joeun.daeyeohaeyoung.domain.crypto.repository;

import com.joeun.daeyeohaeyoung.domain.crypto.entity.ServerKeyStatus;
import com.joeun.daeyeohaeyoung.domain.crypto.entity.ServerSigningKey;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ServerSigningKeyRepository extends JpaRepository<ServerSigningKey, Long> {
    Optional<ServerSigningKey> findByKeyId(String keyId);
    Optional<ServerSigningKey> findFirstByStatusOrderByCreatedAtDesc(ServerKeyStatus status);
}