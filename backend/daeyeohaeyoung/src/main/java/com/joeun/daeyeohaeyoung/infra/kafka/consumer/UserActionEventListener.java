package com.joeun.daeyeohaeyoung.infra.kafka.consumer;

import com.joeun.daeyeohaeyoung.domain.recommend.buffer.CFVectorUpdateBuffer;
import com.joeun.daeyeohaeyoung.domain.recommend.service.VectorService;
import com.joeun.daeyeohaeyoung.global.common.event.KafkaEvent;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class UserActionEventListener {

    private final VectorService vectorService;

    @KafkaListener(
            topics = "${spring.kafka.consumer.user-action-topic-by-user}",
            groupId = "${spring.kafka.consumer.vector-update-group-user-id}",
            containerFactory = "kafkaUserActionConsumerBatchFactory",
            concurrency = "24"
    )
    public void onUserBatch(List<UserActionEvent> batch, Acknowledgment ack) {
        if (!batch.isEmpty()) {
            vectorService.updateVectors(batch);
        }
        ack.acknowledge();
    }

    @KafkaListener(
            topics = "${spring.kafka.consumer.user-action-topic-by-item}",
            groupId = "${spring.kafka.consumer.vector-update-group-item-id}",
            containerFactory = "kafkaUserActionConsumerBatchFactory",
            concurrency = "24"
    )
    public void onItemBatch(List<UserActionEvent> batch, Acknowledgment ack) {
        if (!batch.isEmpty()) {
            vectorService.updateVectors(batch);
        }
        ack.acknowledge();
    }
}