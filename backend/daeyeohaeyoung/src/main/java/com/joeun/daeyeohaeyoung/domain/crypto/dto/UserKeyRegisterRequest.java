package com.joeun.daeyeohaeyoung.domain.crypto.dto;

public record UserKeyRegisterRequest(
        String algorithm,     // "RSA-PSS-2048/SHA-256"
        String publicKeyPem   // -----BEGIN PUBLIC KEY----- ... -----END PUBLIC KEY-----
) {}
