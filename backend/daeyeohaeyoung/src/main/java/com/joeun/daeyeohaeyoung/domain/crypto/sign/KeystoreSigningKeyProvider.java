package com.joeun.daeyeohaeyoung.domain.crypto.sign;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.security.*;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "signing.provider", havingValue = "keystore", matchIfMissing = true)
public class KeystoreSigningKeyProvider implements ServerSigningKeyProvider {

    private final SigningProperties props;
    private final ResourceLoader resourceLoader; // ★ 추가

    private PrivateKey privateKey;
    private PublicKey publicKey;

    @PostConstruct
    void load() {
        String path = props.getKeystore().getPath();
        Resource resource = resourceLoader.getResource(path);

        if (!resource.exists()) {
            throw new IllegalStateException("Keystore not found at " + path);
        }

        try (InputStream is = resource.getInputStream()) {
            KeyStore ks = KeyStore.getInstance("PKCS12");
            ks.load(is, props.getKeystore().getPassword().toCharArray());

            Key key = ks.getKey(
                    props.getKeystore().getKeyAlias(),
                    props.getKeystore().getKeyPassword().toCharArray()
            );
            if (!(key instanceof PrivateKey pk)) {
                throw new IllegalStateException("Alias " + props.getKeystore().getKeyAlias() + " does not contain a PrivateKey");
            }
            this.privateKey = pk;
            this.publicKey = ks.getCertificate(props.getKeystore().getKeyAlias()).getPublicKey();
        } catch (UnrecoverableKeyException e) {
            throw new IllegalStateException("Wrong key-password for alias " + props.getKeystore().getKeyAlias(), e);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to load signing keystore at " + path, e);
        }
    }

    @Override public String getKeyId()       { return props.getKeyId(); }
    @Override public String getAlgorithm()   { return props.getAlgorithm(); }
    @Override public PrivateKey getPrivateKey() { return privateKey; }
    @Override public PublicKey  getPublicKey()  { return publicKey; }
}
