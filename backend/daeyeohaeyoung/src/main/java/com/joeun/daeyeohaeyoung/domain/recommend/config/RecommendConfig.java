package com.joeun.daeyeohaeyoung.domain.recommend.config;

import co.elastic.clients.elasticsearch.ElasticsearchClient;
import com.joeun.daeyeohaeyoung.domain.recommend.repository.RedisEsVectorStore;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;

@Configuration
@EnableConfigurationProperties(RecommendProperties.class)
public class RecommendConfig {
    @Bean
    public RedisEsVectorStore redisEsVectorStore(
            RecommendProperties props,
            RedisTemplate<String, byte[]> bytesRedis,
            StringRedisTemplate strRedis,
            ElasticsearchClient esClient
    ) {
        int dim = props.getVectorDim();
        String itemIndex = props.getEs().getItemIndex();
        return new RedisEsVectorStore(dim, bytesRedis, strRedis, esClient, itemIndex);
    }
}
