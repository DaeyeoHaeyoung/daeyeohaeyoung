package com.joeun.daeyeohaeyoung.domain.crypto.sign;

import com.joeun.daeyeohaeyoung.domain.crypto.util.HexUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.security.Signature;
import java.security.spec.MGF1ParameterSpec;
import java.security.spec.PSSParameterSpec;
import java.util.Base64;

@Component
@RequiredArgsConstructor
public class RsaPssServerSigner implements ServerSigner {

    private final ServerSigningKeyProvider keyProvider;

    @Override
    public String getKeyId() {
        return keyProvider.getKeyId();
    }

    @Override
    public String getAlgorithm() {
        return keyProvider.getAlgorithm();
    }

    @Override
    public String signHashBase64Url(String hexHash) {
        try {
            byte[] hashBytes = HexUtil.hexToBytes(hexHash);

            Signature signer = Signature.getInstance("RSASSA-PSS");
            signer.setParameter(new PSSParameterSpec(
                    "SHA-256",
                    "MGF1",
                    MGF1ParameterSpec.SHA256,
                    32,
                    1
            ));
            signer.initSign(keyProvider.getPrivateKey());
            signer.update(hashBytes);

            byte[] sigBytes = signer.sign();
            return Base64.getUrlEncoder().withoutPadding().encodeToString(sigBytes);
        } catch (Exception e) {
            throw new IllegalStateException("Server signing failed", e);
        }
    }
}