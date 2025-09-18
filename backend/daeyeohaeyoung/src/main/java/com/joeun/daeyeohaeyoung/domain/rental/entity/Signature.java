package com.joeun.daeyeohaeyoung.domain.rental.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "signatures",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_signatures_rental", columnNames = "rental_id")
        },
        indexes = {
                @Index(name = "idx_signatures_rental", columnList = "rental_id"),
                @Index(name = "idx_signatures_signer", columnList = "signer_user_id")
        }
)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder(toBuilder = true)
@EntityListeners(AuditingEntityListener.class)
public class Signature {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "rental_id", nullable = false)
    private Long rentalId;        // rentals.id (unique)

    @Column(name = "signer_user_id", nullable = false)
    private Long signerUserId;    // 서명자(대여자) users.id

    @Column(name = "image_key", nullable = false, length = 500)
    private String imageKey;      // S3 키

    @CreatedDate
    @Column(name = "signed_at", updatable = false, nullable = false)
    private LocalDateTime signedAt;

    @PrePersist
    void prePersist() {
        if (this.signedAt == null) {
            this.signedAt = LocalDateTime.now();
        }

        // imageKey 빈값 방지
        if (imageKey != null) imageKey = imageKey.trim();
    }
}
