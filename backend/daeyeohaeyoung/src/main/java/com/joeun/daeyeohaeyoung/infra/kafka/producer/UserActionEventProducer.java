package com.joeun.daeyeohaeyoung.infra.kafka.producer;

import com.joeun.daeyeohaeyoung.global.common.event.KafkaEvent;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.event.EventListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class UserActionEventProducer {

    private final KafkaTemplate<String, KafkaEvent> kafkaTemplate;

    @Value("${spring.kafka.topic.user-action-topic-by-user}")
    private String USER_TOPIC;
    @Value("${spring.kafka.topic.user-action-topic-by-item}")
    private String ITEM_TOPIC;

    @Async
    @EventListener
    @Retryable(
            value = Exception.class,
            maxAttempts = 3,
            backoff = @Backoff(delay = 2000, multiplier = 2)
    )
    public void handleUserActionEventToUser(UserActionEvent event) {
        kafkaTemplate.send(USER_TOPIC, String.valueOf(event.getUserId()), event);
    }

    @Async
    @EventListener
    @Retryable(
            value = Exception.class,
            maxAttempts = 3,
            backoff = @Backoff(delay = 2000, multiplier = 2)
    )
    public void handleUserActionEventToItem(UserActionEvent event) {
        kafkaTemplate.send(ITEM_TOPIC, String.valueOf(event.getItemId()), event);
    }
}
