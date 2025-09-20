package com.joeun.daeyeohaeyoung.domain.crypto.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.joeun.daeyeohaeyoung.domain.crypto.util.CryptoJsonCanonicalizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class CryptoCanonicalConfig {
    @Bean
    public CryptoJsonCanonicalizer cryptoJsonCanonicalizer(ObjectMapper om){
        return new CryptoJsonCanonicalizer(om);
    }
}
