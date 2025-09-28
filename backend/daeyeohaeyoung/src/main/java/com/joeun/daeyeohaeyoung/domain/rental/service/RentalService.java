package com.joeun.daeyeohaeyoung.domain.rental.service;

import com.joeun.daeyeohaeyoung.domain.crypto.entity.SignatureStatus;
import com.joeun.daeyeohaeyoung.domain.crypto.service.UserPublicKeyService;
import com.joeun.daeyeohaeyoung.domain.crypto.sign.ServerSigner;
import com.joeun.daeyeohaeyoung.domain.crypto.verify.CryptoVerifier;
import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.AccountBalanceDto;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Hold.CreateHoldRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Hold.CreateHoldResponse;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.LedgerStatus;
import com.joeun.daeyeohaeyoung.domain.finance.exception.PaymentException;
import com.joeun.daeyeohaeyoung.domain.finance.service.FinAccountService;
import com.joeun.daeyeohaeyoung.domain.finance.service.PaymentService;
import com.joeun.daeyeohaeyoung.domain.finance.service.Resolver.DbAccountResolver;
import com.joeun.daeyeohaeyoung.domain.finance.service.Resolver.DbUserKeyResolver;
import com.joeun.daeyeohaeyoung.domain.finance.web.PaymentErrCode;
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
import com.joeun.daeyeohaeyoung.domain.user.service.UserReliabilityService;
import com.joeun.daeyeohaeyoung.global.common.PresignResponse;
import com.joeun.daeyeohaeyoung.global.storage.ImageStoragePort;
import com.joeun.daeyeohaeyoung.global.util.TokenUtil;
import com.joeun.daeyeohaeyoung.infra.S3.S3ImageMetaService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

import static com.joeun.daeyeohaeyoung.domain.finance.entity.enums.LedgerStatus.PENDING;
import static com.joeun.daeyeohaeyoung.domain.finance.entity.enums.LedgerStatus.POSTED;
import static java.time.LocalTime.now;
import static javax.management.remote.JMXConnectionNotification.FAILED;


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

    private final S3ImageMetaService s3ImageMetaService;
    private final UserReliabilityService userReliabilityService;
    private final FinAccountService finAccountService;
    private final DbUserKeyResolver dbUserKeyResolver;
    private final DbAccountResolver dbAccountResolver;
    private final PaymentService paymentService;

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

        //총 대여료 계산
        LocalDate startDate = LocalDate.now(ZoneId.of("Asia/Seoul"));
        long days = Math.max(1, ChronoUnit.DAYS.between(startDate, qr.getProposedDueAt()) + 1);

        BigDecimal dailyAmount = BigDecimal.valueOf(daily); // daily: 일 대여료(원)
        BigDecimal totalAmount = dailyAmount.multiply(BigDecimal.valueOf(days));

        //통장 잔고 확인(대여료 총액과 비교)
        String userKey = dbUserKeyResolver.resolve(renterId);
        String accountNo = dbAccountResolver.resolveWithdrawalAccountNo(renterId);
        AccountBalanceDto balResp = finAccountService.inquireBalance(userKey, accountNo);

        if (balResp == null || balResp.getBalance() == null) {
            throw new PaymentException(PaymentErrCode.BALANCE_INQUIRY_FAILED, HttpStatus.BAD_GATEWAY);
        }

        BigDecimal balance = balResp.getBalance();
        if (balance.compareTo(totalAmount) < 0) {
            throw new PaymentException(PaymentErrCode.INSUFFICIENT_BALANCE, HttpStatus.PAYMENT_REQUIRED);
        }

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

    @Transactional
    public SellerDraftResponse createDraft(SellerDraftRequest req, Long sellerId) {
        // 1) 아이템 잠금 및 상태 체크
        Item item = itemRepository.findByIdForUpdate(req.itemId())
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));
        if (item.getStatus() != ItemStatus.AVAILABLE) {
            throw new RentalException(RentalErrCode.ITEM_NOT_AVAILABLE);
        }

        // 2) 렌탈 생성(PENDING_SIGN) — 초안 단계라 renterId는 아직 없음(null 허용 필수)
        Rental rental = Rental.builder()
                .itemId(item.getId())
                .sellerId(sellerId)
                .renterId(null) // QR 스캔하는 순간 확정됨
                .dueAt(req.dueAt())
                .dailyRentAmount(req.dailyRentAmount())
                .lateFeeAmt(req.lateFeeAmt())
                .damageCompAmount(req.damageCompAmount())
                .totalRentAmount(0L)
                .status(RentalStatus.PENDING_SIGN)
                .build();
        rentalRepository.save(rental);

        // 3) 판매자 손서명 이미지가 있으면 저장 (선택)
        if (req.imageKey() != null && !req.imageKey().isBlank()) {
            Signature sellerSign = Signature.builder()
                    .rentalId(rental.getId())
                    .signerUserId(sellerId)
                    .imageKey(req.imageKey())
                    .build();
            signatureRepository.save(sellerSign);
        }

        // (선택) 판매자 전자서명(req.kid, payloadHash, userSigB64u) 검증 및 저장은 이후 확장

        // 4) QR 발급 (rentalId + jti 고정)
        String jti = UUID.randomUUID().toString();
        String qrUrl = deepLinkPrefix + jti; // 실제 앱 프로토콜/딥링크로 교체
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


    // 1) 계약 JSON(payload) 조회 — 프론트가 이걸 정규화/해시/서명에 사용
    @Transactional(readOnly = true)
    public ContractPayloadResponse getContractPayload(Long rentalId, Long userId) {
        Rental rental = rentalRepository.findById(rentalId)
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));

        // 권한: 판매자 또는 대여자여야 함(대여자는 나중에 스캔 후 renterId가 세팅됨)
        if (rental.getSellerId() != null && !rental.getSellerId().equals(userId)
                && rental.getRenterId() != null && !rental.getRenterId().equals(userId)) {
            throw new RentalException(RentalErrCode.RENTAL_STATE_INVALID);
        }

        // (옵션) 판매자/대여자 손서명 이미지 메타 조회 — 지금은 생략
        RentalContractPayload.ImageMeta img = null;

        var payload = contractSnapshotService.buildPayload(
                rental.getId(),
                rental.getItemId(),
                rental.getSellerId(),
                rental.getRenterId(),
                rental.getStatus().name(),
                rental.getStartAt() != null ? rental.getStartAt() : null,
                rental.getDueAt() != null ? rental.getDueAt() : null,
                rental.getDailyRentAmount(),
                rental.getTotalRentAmount(),
                rental.getLateFeeAmt(),
                rental.getDamageCompAmount(),
                "v2025-09",
                img,
                Map.of("source", "payload-api") // 필요시 메타
        );

        String canonicalJson = contractSnapshotService.toCanonicalJson(payload);
        String payloadHash = contractSnapshotService.toPayloadHash(canonicalJson);

        return new ContractPayloadResponse(canonicalJson, payloadHash, payload);
    }
    //2) 전자서명 제출 → (양측 완료 시) 서버 카운터서명 & ACTIVE
    @Transactional
    public RentalResponse submitSignature(Long rentalId, SignCommitRequest req, Long userId) {

        if (req.imageKey() == null || req.imageKey().isBlank()) {
            throw new RentalException(RentalErrCode.SIGN_IMAGE_MISSING);
        }
        if (req.kid() == null || req.kid().isBlank()
                || req.userSigB64u() == null || req.userSigB64u().isBlank()) {
            throw new RentalException(RentalErrCode.SIGNATURE_REQUIRED);
        }

        // 1) 렌탈 락
        Rental rental = rentalRepository.findById(rentalId)
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));
        if (rental.getStatus() != RentalStatus.PENDING_SIGN) {
            throw new RentalException(RentalErrCode.RENTAL_STATE_INVALID);
        }

        // 2) (중요) QR 스캔 단계에서 renterId를 세팅해야 함 (현재 null이면 여기서 세팅)
        if (rental.getRenterId() == null) {
            rental.setRenterId(userId); // 스캔 없이 바로 서명하는 흐름이라면 여기서 확정
        }

        // 3) 계약 payload 재구성 → 정규화 → 해시
        var payloadRes = getContractPayload(rentalId, userId);
        String canonicalJson = payloadRes.canonicalJson();
        String serverHash = payloadRes.payloadHashSha256();

        // 4) (선택) 클라가 보낸 해시와 비교
        if (req.payloadHash() != null && !req.payloadHash().isBlank()
                && !serverHash.equalsIgnoreCase(req.payloadHash())) {
            throw new RentalException(RentalErrCode.PAYLOAD_HASH_MISMATCH);
        }

        // 5) 사용자 서명 검증 (주석: 실제 구현체로 교체)
         var userKey = userPublicKeyService.getActiveKey(userId, req.kid());
        boolean ok = cryptoVerifier.verifyRsaPssSha256(userKey.getPublicKeyPem(),
                canonicalJson.getBytes(StandardCharsets.UTF_8),
                base64UrlDecode(req.userSigB64u()));
         if (!ok) throw new RentalException(RentalErrCode.USER_SIGNATURE_INVALID);

        // 6) 손서명 이미지 저장
        Signature sign = Signature.builder()
                .rentalId(rentalId)
                .signerUserId(userId)
                .imageKey(req.imageKey())
                .build();
        signatureRepository.save(sign);

        // 7) 서버 카운터서명 & 서명 메타 저장 (주석: 실제 구현체로 교체)
         String serverSigB64u = serverSigner.signHashBase64Url(serverHash);
         String serverKeyId   = serverSigner.getKeyId();

        // 8) 총액 계산 + 상태 전환
        LocalDate startDate = LocalDate.now(ZoneId.of("Asia/Seoul"));
        LocalDate dueDate   = rental.getDueAt().toLocalDate();
        long days = Math.max(1, ChronoUnit.DAYS.between(startDate, dueDate) + 1);
        long total = days * rental.getDailyRentAmount();
        if (total <= 0) {
            throw new PaymentException(PaymentErrCode.INVALID_HOLD_AMOUNT, HttpStatus.BAD_REQUEST);
        }

        Item item = itemRepository.findById(rental.getItemId())
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));
        if (item.getStatus() != ItemStatus.AVAILABLE) {
            throw new RentalException(RentalErrCode.ITEM_NOT_AVAILABLE);
        }
        item.changeStatus(ItemStatus.RENTED);

        rental.setStartAt(LocalDateTime.now(ZoneId.of("Asia/Seoul")));
        rental.setTotalRentAmount(total);
        rental.setStatus(RentalStatus.ACTIVE);
        Long borrowerId = rental.getRenterId();
        if (borrowerId != null) {
            userReliabilityService.onBorrowStarted(borrowerId);
        }

        // 9) /payment/hold 생성
        CreateHoldRequest holdRequest = CreateHoldRequest.builder()
            .rentalId(rentalId)
            .payerUserId(userId)
            .amount(Long.valueOf(total))
            .build();

        CreateHoldResponse holdResp = paymentService.createHold(holdRequest);
        if (holdResp.getData().getStatus().equals(LedgerStatus.FAILED)) {
            throw new PaymentException(PaymentErrCode.HOLD_FAILED, HttpStatus.BAD_GATEWAY);
        }

        var rcs = RentalContractSignature.builder()
                .rentalId(rentalId)
                .payloadJson(canonicalJson)
                .payloadHashSha256(serverHash)
                .userKeyId(req.kid())
                .userSigB64u(req.userSigB64u())
                .serverKeyId(serverKeyId)
                .serverSigB64u(serverSigB64u)
                .status(SignatureStatus.COUNTERSIGNED) // or "FINALIZED"
                .challenge(randomChallenge())
                .signedAt(Instant.now())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        rentalContractSignatureRepository.save(rcs);
        // 응답 DTO
        item = itemRepository.findById(rental.getItemId())
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));
        return RentalResponse.from(rental, item);
    }

    private RentalContractPayload.ImageMeta s3QueryImageMeta(String imageKey) {
        // bucket 은 config 또는 imageKey 파싱으로 결정
        String bucket = "daeyo-item";
        return s3ImageMetaService.headObject(bucket, imageKey);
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
