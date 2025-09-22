package com.joeun.daeyeohaeyoung.domain.crypto.sign;

public interface ServerSigner {
    String getKeyId();
    String getAlgorithm();
    String signHashBase64Url(String hexHash);
}