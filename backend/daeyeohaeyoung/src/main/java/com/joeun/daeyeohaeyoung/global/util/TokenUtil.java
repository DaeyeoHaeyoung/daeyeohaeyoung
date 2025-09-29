package com.joeun.daeyeohaeyoung.global.util;


import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.UUID;

public final class TokenUtil {
    private static final SecureRandom RND = new SecureRandom();
    private TokenUtil() {}

    public static String newJti() { return UUID.randomUUID().toString(); }

    public static String randomOpaqueToken() {
        byte[] buf = new byte[48];
        RND.nextBytes(buf);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(buf);
    }

    public static String sha256(String s) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(md.digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
