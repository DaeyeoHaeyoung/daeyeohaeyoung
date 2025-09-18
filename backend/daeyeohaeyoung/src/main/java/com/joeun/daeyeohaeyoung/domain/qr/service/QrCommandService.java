package com.joeun.daeyeohaeyoung.domain.qr.service;


import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import com.joeun.daeyeohaeyoung.domain.item.exception.ItemException;
import com.joeun.daeyeohaeyoung.domain.item.repository.ItemRepository;
import com.joeun.daeyeohaeyoung.domain.item.web.ItemErrCode;
import com.joeun.daeyeohaeyoung.domain.qr.dto.PickupQrIssueRequest;
import com.joeun.daeyeohaeyoung.domain.qr.dto.QrIssueResponse;
import com.joeun.daeyeohaeyoung.domain.qr.entity.QrAct;
import com.joeun.daeyeohaeyoung.domain.qr.entity.QrToken;
import com.joeun.daeyeohaeyoung.domain.qr.exception.QrException;
import com.joeun.daeyeohaeyoung.domain.qr.repository.QrTokenRepository;

import com.joeun.daeyeohaeyoung.domain.qr.web.QrErrCode;
import com.joeun.daeyeohaeyoung.global.util.TokenUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class QrCommandService {

    private final ItemRepository itemRepository;
    private final QrTokenRepository qrTokenRepository;

    // 앱에서 스캔할 딥링크/URL prefix (환경설정으로 분리)
    @Value("${qr.deep-link-prefix:daeyo://qr?token=}")
    private String deepLinkPrefix;

    /**
     * 픽업 QR 발급 (판매자)
     */
    @Transactional
    public QrIssueResponse issuePickupQr(Long sellerId, PickupQrIssueRequest req) {
        Item item = itemRepository.findById(req.itemId())
                .orElseThrow(() -> new ItemException(ItemErrCode.ITEM_NOT_FOUND, HttpStatus.NOT_FOUND));

        if (!item.getOwnerId().equals(sellerId)) {
            throw new QrException(QrErrCode.PERMISSION_DENIED, HttpStatus.FORBIDDEN);
        }
        if (item.getStatus() != ItemStatus.AVAILABLE) {
            throw new ItemException(ItemErrCode.INVALID_ITEM_STATUS, HttpStatus.CONFLICT);
        }

        // 토큰 생성(클라이언트에 노출할 opaque) + 서버 저장용 해시
        String jti = TokenUtil.newJti();
        String opaque = TokenUtil.randomOpaqueToken();
        String tokenHash = TokenUtil.sha256(opaque);

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = now.plusSeconds(req.ttlSeconds());

        QrToken qr = QrToken.builder()
                .jti(jti)
                .act(QrAct.PICKUP)
                .tokenHash(tokenHash)
                .itemId(item.getId())
                .proposedDueAt(req.proposedDueAt())
                .ttlSeconds(req.ttlSeconds())
                .expiresAt(expiresAt)
                .issuedByUserId(sellerId)
                .issuedAt(now)
                .build();

        qr = qrTokenRepository.save(qr);

        String qrUrl = deepLinkPrefix + opaque;
        return new QrIssueResponse(qr.getId(), jti, qrUrl, expiresAt);
    }
}