package com.joeun.daeyeohaeyoung.domain.recommend.service;

import com.joeun.daeyeohaeyoung.domain.recommend.buffer.CFVectorUpdateBuffer;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class VectorUpdateScheduler {

    private final CFVectorUpdateBuffer buffer;
    private final VectorService vectorService;

    private static final int BATCH_SIZE = 200;
    private static final int MIN_BATCH_SIZE = 20;

    @Scheduled(fixedDelay = 10000)
    public void processBatch() {
        if (buffer.size() < MIN_BATCH_SIZE) {
            return;
        }
        List<UserActionEvent> batch = buffer.drain(BATCH_SIZE);
        if (!batch.isEmpty()) {
            vectorService.updateVectors(batch);
        }
    }
}
