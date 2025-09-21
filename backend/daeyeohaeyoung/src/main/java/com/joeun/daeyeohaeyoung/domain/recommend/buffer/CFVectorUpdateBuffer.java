package com.joeun.daeyeohaeyoung.domain.recommend.buffer;

import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentLinkedQueue;

@Component
public class CFVectorUpdateBuffer {

    private final ConcurrentLinkedQueue<UserActionEvent> queue = new ConcurrentLinkedQueue<>();

    public void addEvent(UserActionEvent event) {
        queue.add(event);
    }

    public List<UserActionEvent> drain(int maxBatchSize) {
        List<UserActionEvent> batch = new ArrayList<>(maxBatchSize);
        for (int i = 0; i < maxBatchSize; i++) {
            UserActionEvent e = queue.poll();
            if (e == null) break;
            batch.add(e);
        }
        return batch;
    }

    public int size() {
        return queue.size();
    }
}
