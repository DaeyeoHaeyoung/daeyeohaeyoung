//package com.joeun.daeyeohaeyoung.domain.crypto.util;
//
//import com.fasterxml.jackson.databind.ObjectMapper;
//import lombok.RequiredArgsConstructor;
//
//import java.nio.charset.StandardCharsets;
//import java.security.MessageDigest;
//
//@RequiredArgsConstructor
//public class CryptoJsonCanonicalizer {
//    private final ObjectMapper om;
//
//    public String canonicalize(Object dto) {
//        try {
//            String json = om.writeValueAsString(dto);
//            return new org.erdtman.jcs.JsonCanonicalizer(json).getEncodedString();
//        } catch (Exception e) {
//            throw new IllegalStateException("JCS canonicalization failed", e);
//        }
//    }
//    public String sha256Hex(String canonicalJson) {
//        try {
//            byte[] bytes = canonicalJson.getBytes(StandardCharsets.UTF_8);
//            byte[] hash  = MessageDigest.getInstance("SHA-256").digest(bytes);
//            StringBuilder sb = new StringBuilder(hash.length * 2);
//            for (byte b : hash) sb.append(String.format("%02x", b));
//            return sb.toString();
//        } catch (Exception e) {
//            throw new IllegalStateException("SHA-256 hashing failed", e);
//        }
//    }
//}