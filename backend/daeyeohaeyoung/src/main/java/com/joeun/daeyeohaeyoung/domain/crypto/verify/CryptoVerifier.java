package com.joeun.daeyeohaeyoung.domain.crypto.verify;

public interface CryptoVerifier {
    boolean verifyRsaPssSha256(String publicKeyPem, byte[] hash, byte[] signature);
}
