package com.joeun.daeyeohaeyoung.domain.crypto.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "server_signing_key",
        uniqueConstraints = @UniqueConstraint(name="uq_server_key_id", columnNames = "key_id"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder(toBuilder = true)
public class ServerSigningKey {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name="key_id", nullable=false, length=64)
    private String keyId;

    @Column(name="algorithm", nullable=false, length=32)
    private String algorithm; // "RSA-PSS-2048/SHA-256"

    @Lob
    @Column(name="public_key_pem", nullable=false, columnDefinition = "TEXT")
    private String  publicKeyPem;

    @Enumerated(EnumType.STRING)
    @Column(name="status", nullable=false, length=16)
    private ServerKeyStatus status;

    @Column(name="created_at", nullable=false)
    private Instant createdAt;

    @Column(name="retired_at")
    private Instant retiredAt;
}
