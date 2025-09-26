package com.joeun.daeyeohaeyoung.infra.kafka.config;

import com.joeun.daeyeohaeyoung.global.common.event.ItemCreateEvent;
import com.joeun.daeyeohaeyoung.global.common.event.KafkaEvent;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.ConcurrentKafkaListenerContainerFactory;
import org.springframework.kafka.core.ConsumerFactory;
import org.springframework.kafka.listener.ContainerProperties;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.FixedBackOff;

@Configuration
public class KafkaListenerConfig {

    @Bean
    public ConcurrentKafkaListenerContainerFactory<String, UserActionEvent> kafkaUserActionConsumerBatchFactory(
            @Qualifier("userActionConsumerFactory")
            ConsumerFactory<String, UserActionEvent> cf) {
        var f = new ConcurrentKafkaListenerContainerFactory<String, UserActionEvent>();
        f.setConsumerFactory(cf);
        f.setBatchListener(true);
        f.getContainerProperties().setAckMode(ContainerProperties.AckMode.MANUAL);
        f.setCommonErrorHandler(new DefaultErrorHandler(new FixedBackOff(1000, 3)));
        return f;
    }

    @Bean
    public ConcurrentKafkaListenerContainerFactory<String, ItemCreateEvent> kafkaItemCreateConsumerBatchFactory(
            @Qualifier("itemCreateConsumerFactory")
            ConsumerFactory<String, ItemCreateEvent> cf) {
        var f = new ConcurrentKafkaListenerContainerFactory<String, ItemCreateEvent>();
        f.setConsumerFactory(cf);
        f.setBatchListener(true);
        f.getContainerProperties().setAckMode(ContainerProperties.AckMode.MANUAL);
        f.setCommonErrorHandler(new DefaultErrorHandler(new FixedBackOff(1000, 3)));
        return f;
    }

    @Bean
    public ConcurrentKafkaListenerContainerFactory<String, KafkaEvent> kafkaEventListenerContainerFactory(
            @Qualifier("kafkaEventConsumerFactory")
            ConsumerFactory<String, KafkaEvent> kafkaEventConsumerFactory,
            DefaultErrorHandler errorHandler) {

        ConcurrentKafkaListenerContainerFactory<String, KafkaEvent> factory = new ConcurrentKafkaListenerContainerFactory<>();
        factory.setConsumerFactory(kafkaEventConsumerFactory);
        factory.setCommonErrorHandler(errorHandler);
        return factory;
    }
}
