package com.joeun.daeyeohaeyoung.domain.crypto.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_public_key",
        uniqueConstraints = {
                @UniqueConstraint(name = "uq_user_kid", columnNames = {"user_id","kid"}),
                @UniqueConstraint(name = "uq_user_fp",  columnNames = {"user_id","fingerprint_sha256"})
        })
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder(toBuilder = true)
@EntityListeners(AuditingEntityListener.class)
public class UserPublicKey {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name="user_id", nullable=false)
    private Long userId;

    @Column(name="kid", nullable=false, length=64)
    private String kid;

    @Column(name="algorithm", nullable=false, length=32)
    private String algorithm; // "RSA-PSS-2048/SHA-256"

    @Lob
    @Column(name = "public_key_pem", nullable = false, columnDefinition = "TEXT")
    private String  publicKeyPem;

    @Column(name="fingerprint_sha256", nullable=false, length=64)
    private String fingerprintSha256;

    @Enumerated(EnumType.STRING)
    @Column(name="status", nullable=false, length=16)
    private KeyStatus status;

    @CreatedDate
    @Column(name="created_at", nullable=false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name="updated_at", nullable=false)
    private LocalDateTime updatedAt;

    @Column(name="revoked_at")
    private LocalDateTime revokedAt;

    public UserPublicKey revoke() {
        return this.toBuilder()
                .status(KeyStatus.REVOKED)
                .revokedAt(LocalDateTime.now())
                .build();
    }
}