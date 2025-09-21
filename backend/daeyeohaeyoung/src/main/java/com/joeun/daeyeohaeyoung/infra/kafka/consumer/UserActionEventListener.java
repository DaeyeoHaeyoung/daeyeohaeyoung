package com.joeun.daeyeohaeyoung.infra.kafka.consumer;

import com.joeun.daeyeohaeyoung.domain.recommend.buffer.CFVectorUpdateBuffer;
import com.joeun.daeyeohaeyoung.global.common.event.KafkaEvent;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class UserActionEventListener {

    private final CFVectorUpdateBuffer cfVectorUpdateBuffer;

    @KafkaListener(
            topics = "user-action-event",
            groupId = "${spring.kafka.consumer.group-id}",
            containerFactory = "kafkaEventListenerContainerFactory"
    )
    public void handleUserActionEvent(KafkaEvent event) {
        if (event instanceof UserActionEvent userActionEvent) {
            cfVectorUpdateBuffer.addEvent(userActionEvent);
        } else {
            log.warn("⚠️ 예상치 못한 이벤트 타입 수신: {}", event.getClass().getSimpleName());
        }
    }
}