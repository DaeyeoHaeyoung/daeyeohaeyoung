package com.joeun.daeyeohaeyoung.infra.kafka.consumer;

import com.joeun.daeyeohaeyoung.domain.item.service.ItemService;
import com.joeun.daeyeohaeyoung.domain.recommend.service.ItemVectorWriter;
import com.joeun.daeyeohaeyoung.domain.recommend.service.ItemVectorizer;
import com.joeun.daeyeohaeyoung.global.common.event.ItemCreateEvent;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class ItemCreateEventListener {

    private final ItemVectorizer vectorizer;
    private final ItemVectorWriter writer;

    @KafkaListener(
            topics = "${spring.kafka.consumer.item-create-topic}",
            groupId = "${spring.kafka.consumer.item-create-group-id}",
            containerFactory = "kafkaItemCreateConsumerBatchFactory",
            concurrency = "24"
    )
    public void onUserBatch(List<ItemCreateEvent> batch, Acknowledgment ack) {
        if (batch.isEmpty()) { ack.acknowledge(); return; }

        try {
            List<ItemVectorWriter.ItemDoc> docs = new ArrayList<>(batch.size());
            for (ItemCreateEvent e : batch) {
                float[] vec = vectorizer.embedItem(e.getId(), e.getTitle(), e.getName(), e.getDescription());
                docs.add(new ItemVectorWriter.ItemDoc(e.getId(), vec));
            }

            writer.bulkUpsert(docs);

            ack.acknowledge();
        } catch (Exception ex) {
            log.error("Bulk upsert failed", ex);
            throw new RuntimeException(ex);
        }
    }

}
