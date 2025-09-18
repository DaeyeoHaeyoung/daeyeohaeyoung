package com.joeun.daeyeohaeyoung.domain.crypto.sign;

import java.security.PrivateKey;
import java.security.PublicKey;

public interface ServerSigningKeyProvider {
    String getKeyId();
    String getAlgorithm();
    PrivateKey getPrivateKey(); // 서명용
    PublicKey getPublicKey();   // 메타 등록/검증용
}