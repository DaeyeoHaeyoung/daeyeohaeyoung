package com.joeun.daeyeohaeyoung.domain.rental.entity;

import com.joeun.daeyeohaeyoung.domain.crypto.entity.SignatureStatus;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@Table(name = "rental_contract_signature",
        uniqueConstraints = @UniqueConstraint(name="uq_rental", columnNames = "rental_id"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder(toBuilder = true)
@EntityListeners(AuditingEntityListener.class)
public class RentalContractSignature {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name="rental_id", nullable=false)
    private Long rentalId;

    @Lob
    @Column(name="payload_json", nullable=false, columnDefinition = "TEXT")
    private String payloadJson;                 // JCS 정규화 결과 문자열

    @Column(name="payload_hash_sha256", nullable=false, length=64)
    private String payloadHashSha256;

    @Column(name="challenge", nullable=false, length=64)
    private String challenge;

    @Column(name="user_key_id", nullable=false, length=64)
    private String userKeyId;                   // kid

    @Lob
    @Column(name="user_sig_b64u", nullable=false, columnDefinition = "TEXT")
    private String userSigB64u;

    @Column(name="server_key_id", length=64)
    private String serverKeyId;                 // 카운터서명 키ID

    @Lob
    @Column(name="server_sig_b64u", columnDefinition = "TEXT")
    private String serverSigB64u;

    @Enumerated(EnumType.STRING)
    @Column(name="status", nullable=false, length=16)
    private SignatureStatus status;

    @Column(name="signed_at")
    private Instant signedAt;

    @CreatedDate
    @Column(name="created_at", nullable=false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name="updated_at", nullable=false)
    private Instant updatedAt;

    public RentalContractSignature countersign(String serverKeyId, String serverSigB64u) {
        return this.toBuilder()
                .serverKeyId(serverKeyId)
                .serverSigB64u(serverSigB64u)
                .status(SignatureStatus.COUNTERSIGNED)
                .signedAt(Instant.now())
                .build();
    }
}
