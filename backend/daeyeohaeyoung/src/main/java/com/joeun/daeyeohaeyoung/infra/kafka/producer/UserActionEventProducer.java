package com.joeun.daeyeohaeyoung.infra.kafka.producer;

import com.joeun.daeyeohaeyoung.global.common.event.KafkaEvent;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import lombok.RequiredArgsConstructor;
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
    private static final String TOPIC = "user-action-event";

    @Async
    @EventListener
    @Retryable(
            value = Exception.class,
            maxAttempts = 3,
            backoff = @Backoff(delay = 2000, multiplier = 2)
    )
    public void handleUserActionEvent(UserActionEvent event) {
        kafkaTemplate.send(TOPIC, event);
    }
}
