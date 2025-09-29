package com.joeun.daeyeohaeyoung.domain.crypto.init;

import com.joeun.daeyeohaeyoung.domain.crypto.entity.ServerKeyStatus;
import com.joeun.daeyeohaeyoung.domain.crypto.entity.ServerSigningKey;
import com.joeun.daeyeohaeyoung.domain.crypto.repository.ServerSigningKeyRepository;
import com.joeun.daeyeohaeyoung.domain.crypto.sign.ServerSigningKeyProvider;
import com.joeun.daeyeohaeyoung.domain.crypto.util.PemUtil;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.security.PublicKey;
import java.time.Instant;

@Component
@RequiredArgsConstructor
public class ServerSigningKeyRegistrar {

    private final ServerSigningKeyProvider provider;
    private final ServerSigningKeyRepository repository;

    @PostConstruct
    public void ensureActiveKeyRegistered() {
        repository.findByKeyId(provider.getKeyId()).ifPresentOrElse(
                k -> {}, // 이미 등록됨
                () -> {
                    PublicKey pub = provider.getPublicKey();
                    String pem = PemUtil.toPemPublicKey(pub);
                    repository.save(ServerSigningKey.builder()
                            .keyId(provider.getKeyId())
                            .algorithm(provider.getAlgorithm())
                            .publicKeyPem(pem)
                            .status(ServerKeyStatus.ACTIVE)
                            .createdAt(Instant.now())
                            .build());
                }
        );
    }
}
