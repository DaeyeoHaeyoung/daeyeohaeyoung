package com.joeun.daeyeohaeyoung.domain.rental.service;

import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import com.joeun.daeyeohaeyoung.domain.item.repository.ItemRepository;
import com.joeun.daeyeohaeyoung.domain.qr.entity.QrAct;
import com.joeun.daeyeohaeyoung.domain.qr.entity.QrToken;
import com.joeun.daeyeohaeyoung.domain.qr.repository.QrTokenRepository;
import com.joeun.daeyeohaeyoung.domain.rental.dto.PickupScanResponse;
import com.joeun.daeyeohaeyoung.domain.rental.dto.RentalResponse;
import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import com.joeun.daeyeohaeyoung.domain.rental.entity.RentalStatus;
import com.joeun.daeyeohaeyoung.domain.rental.entity.Signature;
import com.joeun.daeyeohaeyoung.domain.rental.exception.RentalException;
import com.joeun.daeyeohaeyoung.domain.rental.repository.RentalRepository;
import com.joeun.daeyeohaeyoung.domain.rental.repository.SignatureRepository;
import com.joeun.daeyeohaeyoung.domain.rental.web.RentalErrCode;
import com.joeun.daeyeohaeyoung.global.common.PresignResponse;
import com.joeun.daeyeohaeyoung.global.storage.ImageStoragePort;
import com.joeun.daeyeohaeyoung.global.util.TokenUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;


@Service
@RequiredArgsConstructor
public class RentalService {
    private final RentalRepository rentalRepository;
    private final ItemRepository itemRepository;
    private final QrTokenRepository qrTokenRepository;
    private final ImageStoragePort imageStoragePort;
    private final SignatureRepository signatureRepository;

    // 1) QR 스캔 → PENDING_SIGN 생성 + 서명 업로드 presign 함께 응답
    @Transactional
    public PickupScanResponse scanPickup(String rawToken, Long renterId){
        //토큰 해시화, (발급 때 저장해둔 token_hash와 매칭)
        String tokenHash =TokenUtil.sha256(rawToken);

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
        Long late  = item.getLateFeeAmt();
        Long comp  = item.getDamageCompAmount();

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
                .build();
        rentalRepository.save(rental);

        // 토큰 소비 + 렌탈 연결
        qr.setConsumedAt(LocalDateTime.now());
        qr.setConsumedByUserId(renterId);
        qr.setRentalId(rental.getId());

        String filename = "signature.png"; // 프론트가 파일명 전달하면 그걸 쓰기
        PresignResponse presign = imageStoragePort.getUploadPresignedUrl(renterId, filename);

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
    public RentalResponse submitSignature(Long rentalId, Long renterId, String imageKey) {
        if (imageKey == null || imageKey.isBlank()) {
            throw new RentalException(RentalErrCode.SIGN_IMAGE_MISSING);
        }

        Rental rental = rentalRepository.findById(rentalId)
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));
        if (rental.getStatus() != RentalStatus.PENDING_SIGN) {
            throw new RentalException(RentalErrCode.RENTAL_STATE_INVALID);
        }
        if (!rental.getRenterId().equals(renterId)) {
            throw new RentalException(RentalErrCode.RENTAL_STATE_INVALID);
        }

        // 아이템 잠금 + 상태 재확인
        Item item = itemRepository.findByIdForUpdate(rental.getItemId())
                .orElseThrow(() -> new RentalException(RentalErrCode.RENTAL_NOT_FOUND));
        if (item.getStatus() != ItemStatus.AVAILABLE) {
            throw new RentalException(RentalErrCode.ITEM_NOT_AVAILABLE);
        }

        // 서명 저장
        Signature sign = Signature.builder()
                .rentalId(rentalId)
                .signerUserId(renterId)
                .imageKey(imageKey)
                .build();
        signatureRepository.save(sign);
        LocalDateTime start = LocalDateTime.now();   // 로컬 시간
        rental.setStartAt(start);

        // 총 대여료 계산
        LocalDateTime now = LocalDateTime.now();
        LocalDate startDate = now.toLocalDate();
        LocalDate dueDate   = rental.getDueAt().toLocalDate();

        //같은 날이면 1, 16→18 이면 3일
        long days = Math.max(1, ChronoUnit.DAYS.between(startDate, dueDate) + 1);
        long total = days * rental.getDailyRentAmount();
        rental.setTotalRentAmount(total);
        rental.setStatus(RentalStatus.ACTIVE);

        // 아이템 상태 업데이트
        item.changeStatus(ItemStatus.RENTED);

        return RentalResponse.from(rental, item);
    }
}
