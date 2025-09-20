package com.joeun.daeyeohaeyoung.domain.rental.service;

import com.joeun.daeyeohaeyoung.domain.crypto.entity.SignatureStatus;
import com.joeun.daeyeohaeyoung.domain.crypto.service.UserPublicKeyService;
import com.joeun.daeyeohaeyoung.domain.crypto.sign.ServerSigner;
import com.joeun.daeyeohaeyoung.domain.crypto.verify.CryptoVerifier;
import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import com.joeun.daeyeohaeyoung.domain.item.repository.ItemRepository;
import com.joeun.daeyeohaeyoung.domain.qr.entity.QrAct;
import com.joeun.daeyeohaeyoung.domain.qr.entity.QrToken;
import com.joeun.daeyeohaeyoung.domain.qr.repository.QrTokenRepository;
import com.joeun.daeyeohaeyoung.domain.rental.contract.ContractSnapshotService;
import com.joeun.daeyeohaeyoung.domain.rental.contract.RentalContractPayload;
import com.joeun.daeyeohaeyoung.domain.rental.dto.*;
import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import com.joeun.daeyeohaeyoung.domain.rental.entity.RentalContractSignature;
import com.joeun.daeyeohaeyoung.domain.rental.entity.RentalStatus;
import com.joeun.daeyeohaeyoung.domain.rental.entity.Signature;
import com.joeun.daeyeohaeyoung.domain.rental.exception.RentalException;
import com.joeun.daeyeohaeyoung.domain.rental.repository.RentalContractSignatureRepository;
import com.joeun.daeyeohaeyoung.domain.rental.repository.RentalRepository;
import com.joeun.daeyeohaeyoung.domain.rental.repository.SignatureRepository;
import com.joeun.daeyeohaeyoung.domain.rental.web.RentalErrCode;
import com.joeun.daeyeohaeyoung.global.common.PresignResponse;
import com.joeun.daeyeohaeyoung.global.storage.ImageStoragePort;
import com.joeun.daeyeohaeyoung.global.util.TokenUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

import static java.time.LocalTime.now;


@Service
@RequiredArgsConstructor
public class RentalService {
    private final RentalRepository rentalRepository;
    private final ItemRepository itemRepository;
    private final QrTokenRepository qrTokenRepository;
    private final ImageStoragePort imageStoragePort;
    private final SignatureRepository signatureRepository;
    private final RentalContractSignatureRepository rentalContractSignatureRepository;

    private final CryptoVerifier cryptoVerifier;
    private final ContractSnapshotService contractSnapshotService;
    private final UserPublicKeyService userPublicKeyService;
    private final ServerSigner serverSigner;
    @Value("${qr.deep-link-prefix:daeyo://qr?token=}")
    private String deepLinkPrefix;

    // 1) QR 스캔 → PENDING_SIGN 생성 + 서명 업로드 presign 함께 응답
    @Transactional
    public PickupScanResponse scanPickup(String rawToken, Long renterId, String filename) {
        //토큰 해시화, (발급 때 저장해둔 token_hash와 매칭)
        String tokenHash = TokenUtil.sha256(rawToken);

        //토큰 잠금 조회
        QrToken qr = qrTokenRepository.findByHashForUpdate(tokenHash)
                .orElseThrow(() -> new RentalException(RentalErrCode.QR_INVALID));

        if (qr.getAct() != QrAct.PICKUP) throw new RentalException(RentalErrCode.QR_INVALID);
        LocalDateTime now = LocalDateTime.now();
        if (qr.getExpiresAt().isBefore(now)) {
            throw new RentalException(RentalErrCode.QR_EXPIRED);
        }
        if (qr.getConsumedAt() != null) throw new RentalException(RentalErrCode.QR_ALREADY_USED);

        // 아이템 잠금 + 상태 검사
        Item item = itemRepository.findByIdForUpdate(qr.getItemId())
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));
        if (item.getStatus() != ItemStatus.AVAILABLE) {
            throw new RentalException(RentalErrCode.ITEM_NOT_AVAILABLE);
        }
        // 금액 스냅샷 준비
        Long daily = item.getDailyRentAmount();
        Long late = item.getLateFeeAmt();
        Long comp = item.getDamageCompAmount();

        // 렌탈 생성 (PENDING_SIGN)
        Rental rental = Rental.builder()
                .itemId(item.getId())
                .sellerId(item.getOwnerId())
                .renterId(renterId)
                .startAt(null)
                .dueAt(qr.getProposedDueAt())
                .lateFeeAmt(late)
                .dailyRentAmount(daily)
                .damageCompAmount(comp)
                .totalRentAmount(0L) // 서명 확정 시 계산
                .status(RentalStatus.PENDING_SIGN)
                .qrJti(qr.getJti())
                .build();
        rentalRepository.save(rental);

        // 토큰 소비 + 렌탈 연결
        qr.setConsumedAt(LocalDateTime.now());
        qr.setConsumedByUserId(renterId);
        qr.setRentalId(rental.getId());

        String safeFilename = (filename == null || filename.isBlank())
                ? "signature.png"
                : filename;

        PresignResponse presign = imageStoragePort.getUploadPresignedUrl(renterId, safeFilename);

        return new PickupScanResponse(
                rental.getId(),
                item.getId(),
                item.getOwnerId(),
                renterId,
                rental.getStatus().name(),
                rental.getDueAt() != null ? rental.getDueAt().toString() : null,
                daily, late, comp,
                presign.key(), presign.url()
        );
    }

    // 2) 전자서명 제출 → ACTIVE 전환 + item RENTED
    @Transactional
    public RentalResponse submitSignature(Long rentalId, SignCommitRequest req, Long renterId) {

        // ── 0) 기본 검증
        if (req.imageKey() == null || req.imageKey().isBlank()) {
            throw new RentalException(RentalErrCode.SIGN_IMAGE_MISSING);
        }
        if (req.kid() == null || req.kid().isBlank() ||
                req.userSigB64u() == null || req.userSigB64u().isBlank()) {
            throw new RentalException(RentalErrCode.SIGNATURE_REQUIRED);
        }

        // ── 1) 대여/아이템 락 & 상태 검증
        Rental rental = rentalRepository.findByIdForUpdate(rentalId)
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));
        if (rental.getStatus() != RentalStatus.PENDING_SIGN) {
            throw new RentalException(RentalErrCode.RENTAL_STATE_INVALID);
        }
        if (!rental.getRenterId().equals(renterId)) {
            throw new RentalException(RentalErrCode.RENTAL_STATE_INVALID);
        }
        Item item = itemRepository.findByIdForUpdate(rental.getItemId())
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));
        if (item.getStatus() != ItemStatus.AVAILABLE) {
            throw new RentalException(RentalErrCode.ITEM_NOT_AVAILABLE);
        }

        // ── 2) S3 무결성 메타 조회 (버전/체크섬/사이즈/타입) — 구현체에 맞게 교체
        var img = s3QueryImageMeta(req.imageKey());  // ImageMeta {bucket,key,versionId,checksumSHA256,size,contentType}

        // ── 3) 계약 스냅샷 DTO → JCS 정규화 → SHA-256 해시
        var payload = contractSnapshotService.buildPayload(
                rental.getId(),
                rental.getItemId(),
                rental.getSellerId(),
                rental.getRenterId(),
                "PENDING_SIGN",                  // 서명 시점 상태
                null,                            // startAt은 활성화 직후 확정
                rental.getDueAt().toLocalDate().atTime(now()),
                rental.getDailyRentAmount(),
                null,                            // totalRentAmount는 아래에서 계산
                rental.getLateFeeAmt(),
                rental.getDamageCompAmount(),
                "v2025-09",
                img,
                Map.of("qrJti", rental.getQrJti()) // 필요시 메타 보강
        );

        String canonicalJson = contractSnapshotService.toCanonicalJson(payload);
        String serverHash = contractSnapshotService.toPayloadHash(canonicalJson);

        // (선택) 프론트가 보낸 payloadHash와 비교 — 불일치 시 거부
        if (req.payloadHash() != null && !req.payloadHash().isBlank()
                && !serverHash.equalsIgnoreCase(req.payloadHash())) {
            throw new RentalException(RentalErrCode.PAYLOAD_HASH_MISMATCH);
        }

        // ── 4) 사용자 서명 검증 (RSA-PSS / SHA-256 / saltLen=32)
        var userKey = userPublicKeyService.getActiveKey(renterId, req.kid()); // kid로 공개키 로드
        byte[] sigRaw = base64UrlDecode(req.userSigB64u());
        byte[] hashBytes = hexToBytes(serverHash);
        boolean ok = cryptoVerifier.verifyRsaPssSha256(userKey.getPublicKeyPem(), hashBytes, sigRaw);
        if (!ok) throw new RentalException(RentalErrCode.USER_SIGNATURE_INVALID);

        // ── 5) 서버 카운터서명 (옵션)
        String serverSigB64u = serverSigner.signHashBase64Url(serverHash); // 내부적으로 RSA-PSS/256 + saltLen=32
        String serverKeyId = serverSigner.getKeyId();

        // ── 6) append-only 저장 (rental_contract_signature)
        var rcs = RentalContractSignature.builder()
                .rentalId(rentalId)
                .payloadJson(canonicalJson)
                .payloadHashSha256(serverHash)
                .challenge(randomChallenge())           // 필요 시
                .userKeyId(req.kid())
                .userSigB64u(req.userSigB64u())
                .serverKeyId(serverKeyId)
                .serverSigB64u(serverSigB64u)
                .status(SignatureStatus.COUNTERSIGNED)
                .signedAt(Instant.now())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();
        rentalContractSignatureRepository.save(rcs);

        // ── 7) 총 대여료 계산 및 상태 전이
        //     - 하루 최소 1일 과금: [startDate..dueDate] 포함 일수
        LocalDate startDate = LocalDate.now(ZoneId.of("Asia/Seoul"));
        LocalDate dueDate = rental.getDueAt().toLocalDate(); // DB타입에 맞게 보정
        long days = Math.max(1, ChronoUnit.DAYS.between(startDate, dueDate) + 1);
        long total = days * rental.getDailyRentAmount();

        rental.setStartAt(LocalDateTime.now(ZoneId.of("Asia/Seoul")));
        rental.setTotalRentAmount(total);
        rental.setStatus(RentalStatus.ACTIVE);
        item.changeStatus(ItemStatus.RENTED);

        return RentalResponse.from(rental, item);
    }

    @Transactional
    public SellerDraftResponse createDraft(SellerDraftRequest req, Long sellerId) {
        // 1. 아이템 확인 및 잠금
        Item item = itemRepository.findByIdForUpdate(req.itemId())
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));
        if (item.getStatus() != ItemStatus.AVAILABLE) {
            throw new RentalException(RentalErrCode.ITEM_NOT_AVAILABLE);
        }

        // 2. Rental 엔티티 생성 (PENDING_SIGN)
        Rental rental = Rental.builder()
                .itemId(item.getId())
                .sellerId(sellerId)
                .renterId(null)
                .dueAt(req.dueAt())
                .dailyRentAmount(req.dailyRentAmount())
                .lateFeeAmt(req.lateFeeAmt())
                .damageCompAmount(req.damageCompAmount())
                .totalRentAmount(0L)
                .status(RentalStatus.PENDING_SIGN)
                .build();
        rentalRepository.save(rental);

        // 3. 판매자 서명 기록 (전자서명 + 손서명 이미지)
        if (req.userSigB64u() != null && !req.userSigB64u().isBlank()) {
            // 공개키 확인 후 전자서명 저장
            // userPublicKeyService.getActiveKey(sellerId, req.kid()) ...
        }
        if (req.imageKey() != null && !req.imageKey().isBlank()) {
            Signature sign = Signature.builder()
                    .rentalId(rental.getId())
                    .signerUserId(sellerId)
                    .imageKey(req.imageKey())
                    .build();
            signatureRepository.save(sign);
        }

        // 4. QR 발급
        String jti = UUID.randomUUID().toString();
        String qrUrl = deepLinkPrefix + jti;
        LocalDateTime expiresAt = LocalDateTime.now().plusSeconds(180);

        QrToken qr = QrToken.builder()
                .jti(jti)
                .act(QrAct.PICKUP)
                .tokenHash(TokenUtil.sha256(jti))
                .itemId(item.getId())
                .proposedDueAt(req.dueAt())
                .ttlSeconds(180)
                .expiresAt(expiresAt)
                .issuedByUserId(sellerId)
                .issuedAt(LocalDateTime.now())
                .rentalId(rental.getId())
                .build();
        qrTokenRepository.save(qr);

        return new SellerDraftResponse(rental.getId(), qrUrl, expiresAt);
    }




    private RentalContractPayload.ImageMeta s3QueryImageMeta(String imageKey) {
        // S3 HEAD Object 등으로 메타 조회하여 채우세요
        return new RentalContractPayload.ImageMeta(
                "daeyo-bucket", imageKey, "v123", "abc123...", 12345L, "image/png"
        );
    }

    private static byte[] hexToBytes(String hex) {
        int len = hex.length();
        byte[] out = new byte[len / 2];
        for (int i = 0; i < len; i += 2) out[i / 2] = (byte) Integer.parseInt(hex.substring(i, i + 2), 16);
        return out;
    }

    private static byte[] base64UrlDecode(String s) {
        String p = s.replace('-', '+').replace('_', '/');
        int pad = (4 - p.length() % 4) % 4;
        return Base64.getDecoder().decode(p + "====".substring(0, pad));
    }

    private static String randomChallenge() {
        return UUID.randomUUID().toString().replace("-", "");
    }

}
