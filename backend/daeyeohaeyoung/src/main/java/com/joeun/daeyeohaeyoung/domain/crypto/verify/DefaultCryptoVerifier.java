package com.joeun.daeyeohaeyoung.domain.crypto.verify;

import com.joeun.daeyeohaeyoung.domain.crypto.util.KeyUtil;
import org.springframework.stereotype.Component;

import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.MGF1ParameterSpec;
import java.security.spec.PSSParameterSpec;

@Component
public class DefaultCryptoVerifier implements CryptoVerifier {

    @Override
    public boolean verifyRsaPssSha256(String publicKeyPem, byte[] hash, byte[] signature) {
        try {
            PublicKey publicKey = KeyUtil.parsePublicKeyFromPem(publicKeyPem);

            Signature verifier = Signature.getInstance("RSASSA-PSS");
            verifier.setParameter(new PSSParameterSpec(
                    "SHA-256",
                    "MGF1",
                    MGF1ParameterSpec.SHA256,
                    32, // salt length
                    1
            ));

            verifier.initVerify(publicKey);
            verifier.update(hash);
            return verifier.verify(signature);
        } catch (Exception e) {
            return false;
        }
    }
}
