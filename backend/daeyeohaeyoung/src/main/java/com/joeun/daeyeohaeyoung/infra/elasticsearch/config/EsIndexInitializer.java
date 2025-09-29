package com.joeun.daeyeohaeyoung.infra.elasticsearch.config;

import co.elastic.clients.elasticsearch.ElasticsearchClient;
import co.elastic.clients.elasticsearch.indices.ExistsRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.joeun.daeyeohaeyoung.domain.recommend.config.RecommendProperties;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class EsIndexInitializer {

    private final ElasticsearchClient es;
    private final RecommendProperties props;

    @Bean
    public ApplicationRunner initItemsIndexFromJson() {
        return args -> {
            String index = props.getEs().getItemIndex(); // e.g. "items"
            int dims = props.getVectorDim();             // e.g. 64

            // 이미 있으면 스킵
            boolean exists = es.indices()
                    .exists(ExistsRequest.of(b -> b.index(index))).value();
            if (exists) {
                log.info("[ES] index '{}' already exists. skip init.", index);
                return;
            }

            // 리소스 읽고 플레이스홀더 치환
            String mappingJson = loadResourceAsString("es/items-mapping.json")
                    .replace("${DIMS}", Integer.toString(dims));

            // withJson 으로 그대로 전송
            es.indices().create(c -> c
                    .index(index)
                    .withJson(new java.io.StringReader(mappingJson))
            );

            log.info("[ES] index '{}' created from JSON (dims={}).", index, dims);
        };
    }

    private static String loadResourceAsString(String path) throws IOException {
        var res = new ClassPathResource(path);
        try (InputStream in = res.getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}