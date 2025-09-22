package com.joeun.daeyeohaeyoung.domain.rental.dto;

public record SignCommitRequest(
        String kid,           // 사용자 공개키 식별자
        String payloadHash,   // 프론트가 보낸 해시(검증용) — 서버에서 재계산/비교
        String userSigB64u,   // 사용자 서명 (Base64URL)
        String imageKey       // S3에 업로드된 서명 이미지 key
) {}