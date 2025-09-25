package com.joeun.daeyeohaeyoung.domain.crypto.service;

import com.joeun.daeyeohaeyoung.domain.crypto.dto.UserKeyRegisterRequest;
import com.joeun.daeyeohaeyoung.domain.crypto.dto.UserKeyRegisterResponse;
import com.joeun.daeyeohaeyoung.domain.crypto.entity.KeyStatus;
import com.joeun.daeyeohaeyoung.domain.crypto.entity.UserPublicKey;
import com.joeun.daeyeohaeyoung.domain.crypto.exception.CryptoException;
import com.joeun.daeyeohaeyoung.domain.crypto.repository.UserPublicKeyRepository;
import com.joeun.daeyeohaeyoung.domain.crypto.util.KeyUtil; // ← util 패키지 쪽으로
import com.joeun.daeyeohaeyoung.domain.crypto.web.CryptoErrCode;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserPublicKeyService {

    private static final int MAX_PEM_LENGTH = 16_384; // 16KB 가드

    private final UserPublicKeyRepository repository;

    @Transactional(readOnly = true)
    public UserPublicKey getActiveKey(Long userId, String kid) {
        return repository.findByUserIdAndKid(userId, kid)
                .filter(k -> k.getStatus() == KeyStatus.ACTIVE)
                .orElseThrow(() -> new CryptoException(
                        CryptoErrCode.USER_KEY_NOT_FOUND, HttpStatus.NOT_FOUND
                ));
    }

    @Transactional
    public UserKeyRegisterResponse register(Long userId, UserKeyRegisterRequest req) {
        requireValidAlgorithm(req.algorithm());
        requireValidPem(req.publicKeyPem());

        // 1) PEM → 공개키 파싱(유효성 체크)
        KeyUtil.parsePublicKeyFromPem(req.publicKeyPem());

        // 2) fingerprint 계산(SPKI DER SHA-256 hex)
        String fp = KeyUtil.fingerprintSha256Hex(req.publicKeyPem());

        // 3) 동일 fingerprint ACTIVE가 이미 있으면 멱등 반환
        var existing = repository.findByUserIdAndFingerprintSha256(userId, fp).orElse(null);
        if (existing != null) {
            if (existing.getStatus() == KeyStatus.ACTIVE) {
                return new UserKeyRegisterResponse(existing.getKid(), existing.getFingerprintSha256(), existing.getStatus().name());
            }
            // REVOKED 상태의 동일 키 제출 시: 새 kid로 신규 등록(이력이 구분되어 추적 가능)
        }

        // 4) kid 발급(가독성 + 충돌 최소화)
        String kid = "user-" + userId + "-" + UUID.randomUUID().toString().substring(0, 8);

        // 5) 저장 (createdAt/updatedAt은 Auditing에 맡김)
        var saved = repository.save(UserPublicKey.builder()
                .userId(userId)
                .kid(kid)
                .algorithm(req.algorithm())
                .publicKeyPem(req.publicKeyPem())
                .fingerprintSha256(fp)
                .status(KeyStatus.ACTIVE)
                .build());

        return new UserKeyRegisterResponse(saved.getKid(), saved.getFingerprintSha256(), saved.getStatus().name());
    }



    private static void requireValidAlgorithm(String algorithm) {
        if (algorithm == null || !algorithm.equals("RSA-PSS-1024/SHA-256")) {
            throw new CryptoException(CryptoErrCode.USER_KEY_MISMATCH, HttpStatus.BAD_REQUEST);
        }
    }

    private static void requireValidPem(String pem) {
        if (pem == null || pem.isBlank()) {
            throw new CryptoException(CryptoErrCode.USER_KEY_NOT_FOUND, HttpStatus.BAD_REQUEST);
        }
        if (pem.length() > MAX_PEM_LENGTH) {
            throw new CryptoException(CryptoErrCode.USER_KEY_MISMATCH, HttpStatus.BAD_REQUEST);
        }
        // 최소한의 형식 체크
        if (!pem.contains("BEGIN PUBLIC KEY") || !pem.contains("END PUBLIC KEY")) {
            throw new CryptoException(CryptoErrCode.USER_KEY_MISMATCH, HttpStatus.BAD_REQUEST);
        }
    }
}
