package com.joeun.daeyeohaeyoung.domain.itemReturn.service;

import com.joeun.daeyeohaeyoung.domain.item.repository.ItemRepository;
import com.joeun.daeyeohaeyoung.domain.itemReturn.dto.ReturnConfirmResponse;
import com.joeun.daeyeohaeyoung.domain.itemReturn.entity.Return;
import com.joeun.daeyeohaeyoung.domain.itemReturn.exception.ReturnException;
import com.joeun.daeyeohaeyoung.domain.itemReturn.repository.ReturnRepository;
import com.joeun.daeyeohaeyoung.domain.itemReturn.web.ReturnErrCode;
import com.joeun.daeyeohaeyoung.domain.qr.entity.QrToken;
import com.joeun.daeyeohaeyoung.domain.qr.repository.QrTokenRepository;
import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import com.joeun.daeyeohaeyoung.domain.rental.entity.RentalStatus;
import com.joeun.daeyeohaeyoung.domain.rental.repository.RentalRepository;
import com.joeun.daeyeohaeyoung.domain.user.service.UserReliabilityService;
import com.joeun.daeyeohaeyoung.global.util.TokenUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;


import static com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus.AVAILABLE;

@Service
@RequiredArgsConstructor
public class ReturnCommandService {

    private final QrTokenRepository qrTokenRepository;
    private final RentalRepository rentalRepository;
    private final ReturnRepository returnRepository;
    private final ItemRepository itemRepository;
    private final UserReliabilityService userReliabilityService;

    @Transactional
    public ReturnConfirmResponse confirmReturnFromQr(String opaqueToken, Long userId) {
        // 1) 토큰 해시화 후 RETURN QR 조회 + 잠금
        String tokenHash = TokenUtil.sha256(opaqueToken);
        QrToken qr = qrTokenRepository.findReturnByHashForUpdate(tokenHash)
                .orElseThrow(() -> new ReturnException(ReturnErrCode.QR_INVALID));

        // 2) 기본 유효성
        if (qr.getExpiresAt() != null && qr.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ReturnException(ReturnErrCode.QR_EXPIRED);
        }
        if (qr.getConsumedAt() != null) {
            throw new ReturnException(ReturnErrCode.QR_ALREADY_USED);
        }
        if (qr.getRentalId() == null) {
            // RETURN QR인데 rentalId가 없다면 설계 오류
            throw new ReturnException(ReturnErrCode.RENTAL_NOT_FOUND);
        }

        // 3) 대여 행 잠금 + 상태/권한 검증
        Rental rental = rentalRepository.findByIdForUpdate(qr.getRentalId())
                .orElseThrow(() -> new ReturnException(ReturnErrCode.RENTAL_NOT_FOUND));

        // 권한 정책: 반납 스캔은 판매자 또는 대여자만 가능 (둘 다 허용)
        if (!rental.getSellerId().equals(userId) && !rental.getRenterId().equals(userId)) {
            throw new ReturnException(ReturnErrCode.PERMISSION_DENIED); // 필요하면 전용 PERMISSION 코드 신설
        }
        if (rental.getStatus() != RentalStatus.ACTIVE) {
            throw new ReturnException(ReturnErrCode.RENTAL_STATE_INVALID);
        }

        // 4) 멱등 체크 (이미 반납 처리된 경우 기존 기록 반환)
        Optional<Return> existingOpt = returnRepository.findByRentalIdForUpdate(rental.getId());
        if (existingOpt.isPresent()) {
            Return existing = existingOpt.get();
            applyReliability(existing, rental);
            return new ReturnConfirmResponse(
                    existing.getId(), existing.getRentalId(), rental.getItemId(),
                    existing.getReturnQrId(), existing.getReturnedAt(), existing.getLateFeeTotal()
            );
        }

        // 5) 연체료 계산
        LocalDateTime now = LocalDateTime.now();
        long lateFeeTotal = 0L;
        LocalDateTime dueAt = rental.getDueAt();      // nullable=false라면 null 체크 생략 가능
        Long perDay = rental.getLateFeeAmt();         // 스냅샷된 일일 연체료

        if (dueAt != null && now.isAfter(dueAt) && perDay != null && perDay > 0) {
            long days = java.time.Duration.between(dueAt, now).toDays();
            if (days <= 0) days = 1;                  // 최소 1일 청구 규칙이 있으면 유지
            lateFeeTotal = days * perDay;
        }

        // 6) returns 레코드 생성
        Return ret = Return.builder()
                .rentalId(rental.getId())
                .returnQrId(qr.getId())
                .returnedAt(now)
                .lateFeeTotal(lateFeeTotal)
                .createdAt(now)
                .build();
        Return saved = returnRepository.save(ret);

        // 7) Rental 상태 변경
        rental.markReturned();
        // item도 AVAILABLE로 원복
        itemRepository.findById(rental.getItemId())
                .ifPresent(item -> item.changeStatus(AVAILABLE));
        qrTokenRepository.markConsumed(qr.getId());

        applyReliability(saved, rental);

        return new ReturnConfirmResponse(
                saved.getId(),
                rental.getId(),
                rental.getItemId(),
                qr.getId(),
                saved.getReturnedAt(),
                saved.getLateFeeTotal()
        );
    }
    private void applyReliability(Return ret, Rental rental) {
        Long renterId = rental.getRenterId();
        Long ownerId  = rental.getSellerId();
        try {
            if (renterId != null) {
                userReliabilityService.onBorrowReturned(renterId);
                if (ret.getLateFeeTotal() != null && ret.getLateFeeTotal() > 0) {
                    userReliabilityService.onLateOccurred(renterId);
                }
            }
            if (ownerId != null) {
                userReliabilityService.onLendReturned(ownerId);
            }
        } catch (Exception e) {
            throw new ReturnException(ReturnErrCode.RELIABILITY_UPDATE_FAILED, e);
        }
    }
}