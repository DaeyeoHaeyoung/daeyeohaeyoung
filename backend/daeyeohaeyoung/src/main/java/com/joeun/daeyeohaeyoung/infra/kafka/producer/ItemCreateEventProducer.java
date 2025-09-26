package com.joeun.daeyeohaeyoung.infra.kafka.producer;

import com.joeun.daeyeohaeyoung.domain.item.dto.ItemCreateAppEvent;
import com.joeun.daeyeohaeyoung.global.common.event.ItemCreateEvent;
import com.joeun.daeyeohaeyoung.global.common.event.KafkaEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@RequiredArgsConstructor
public class ItemCreateEventProducer {

    private final KafkaTemplate<String, KafkaEvent> kafkaTemplate;

    @Value("${spring.kafka.topic.item-create-topic}")
    private String ITEM_CREATE_TOPIC;

    @Async
    @TransactionalEventListener
    @Retryable(
            value = Exception.class,
            maxAttempts = 3,
            backoff = @Backoff(delay = 2000, multiplier = 2)
    )
    public void handleItemCreateEvent(ItemCreateAppEvent event) {
        ItemCreateEvent kafkaEvent = ItemCreateEvent.builder()
                .id(event.id())
                .ownerId(event.ownerId())
                .title(event.title())
                .name(event.name())
                .description(event.description())
                .dailyRentAmount(event.dailyRentAmount())
                .damageCompAmount(event.damageCompAmount())
                .lateFeeAmt(event.lateFeeAmt())
                .imageKey(event.imageKey())
                .latitude(event.latitude())
                .longitude(event.longitude())
                .itemStatus(event.itemStatus())
                .createdAt(event.createdAt())
                .updatedAt(event.updatedAt())
                .maxRentalDays(event.maxRentalDays())
                .build();

        kafkaTemplate.send(ITEM_CREATE_TOPIC, kafkaEvent);
    }
}
