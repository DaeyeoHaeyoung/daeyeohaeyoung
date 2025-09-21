package com.joeun.daeyeohaeyoung.domain.crypto.util;


import java.security.PublicKey;
import java.security.interfaces.RSAPublicKey;
import java.util.Base64;

public final class PemUtil {
    private PemUtil(){}

    public static String toPemPublicKey(PublicKey publicKey) {
        if (!(publicKey instanceof RSAPublicKey)) {
            throw new IllegalArgumentException("Only RSA public keys are supported");
        }
        String base64 = Base64.getEncoder().encodeToString(publicKey.getEncoded());
        return "-----BEGIN PUBLIC KEY-----\n" + base64 + "\n-----END PUBLIC KEY-----\n";
    }
}