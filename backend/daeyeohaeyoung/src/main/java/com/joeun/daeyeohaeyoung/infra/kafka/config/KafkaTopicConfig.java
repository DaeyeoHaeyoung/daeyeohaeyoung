package com.joeun.daeyeohaeyoung.infra.kafka.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaTopicConfig {

    @Bean
    public NewTopic userActionTopicByUser() {
        return TopicBuilder.name("${spring.kafka.topic.user-action-topic-by-user")
                .partitions(24)
                .replicas(3)
                .config("min.insync.replicas", "2")
                .build();
    }

    @Bean
    public NewTopic userActionTopicByItem() {
        return TopicBuilder.name("${spring.kafka.topic.user-action-topic-by-item")
                .partitions(24)
                .replicas(3)
                .config("min.insync.replicas", "2")
                .build();
    }
}
