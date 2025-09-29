package com.joeun.daeyeohaeyoung.infra.kafka.config;

import org.apache.kafka.common.config.TopicConfig;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.core.KafkaAdmin.NewTopics;

@Configuration
public class KafkaTopicConfig {

    @Bean
    public NewTopics kafkaTopics(
            @Value("${spring.kafka.topic.user-action-topic-by-user:user_action_by_user}") String byUser,
            @Value("${spring.kafka.topic.user-action-topic-by-item:user_action_by_item}") String byItem,
            @Value("${spring.kafka.topic.item-create-topic:item-created}") String itemCreate,
            @Value("${spring.kafka.topic.partitions:24}") int partitions,
            @Value("${spring.kafka.topic.replicas:1}") int replicas,
            @Value("${spring.kafka.topic.min-insync-replicas:1}") int minIsr
    ) {
        return new NewTopics(
                TopicBuilder.name(byUser)
                        .partitions(partitions)
                        .replicas(replicas)                 // 로컬 1브로커 → 1
                        .config(TopicConfig.MIN_IN_SYNC_REPLICAS_CONFIG, String.valueOf(minIsr)) // 로컬 → 1
                        .build(),
                TopicBuilder.name(byItem)
                        .partitions(partitions)
                        .replicas(replicas)
                        .config(TopicConfig.MIN_IN_SYNC_REPLICAS_CONFIG, String.valueOf(minIsr))
                        .build(),
                TopicBuilder.name(itemCreate)
                        .partitions(partitions).replicas(replicas)
                        .config(TopicConfig.MIN_IN_SYNC_REPLICAS_CONFIG, String.valueOf(minIsr))
                        .build()
        );
    }
}