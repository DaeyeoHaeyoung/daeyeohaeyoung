package com.joeun.daeyeohaeyoung.domain.recommend.service;

import co.elastic.clients.elasticsearch.ElasticsearchClient;
import co.elastic.clients.elasticsearch.core.BulkRequest;
import co.elastic.clients.elasticsearch.core.BulkResponse;
import com.joeun.daeyeohaeyoung.domain.recommend.config.RecommendProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service @RequiredArgsConstructor @Slf4j
public class ItemVectorWriter {

    private final ElasticsearchClient es;
    private final RecommendProperties props;

    public void bulkUpsert(List<ItemDoc> docs) throws IOException {
        if (docs.isEmpty()) return;

        String index = props.getEs().getItemIndex();
        BulkRequest.Builder bulk = new BulkRequest.Builder();

        for (ItemDoc d : docs) {
            Map<String, Object> doc = new HashMap<>();
            doc.put("item_id", String.valueOf(d.itemId()));
            doc.put("vector", toList(d.vec()));
            doc.put("updated_at", Instant.now().toString());

            bulk.operations(op -> op.index(idx -> idx
                    .index(index)
                    .id(String.valueOf(d.itemId()))
                    .document(doc)));
        }

        BulkResponse resp = es.bulk(bulk.build());

        if (resp.errors()) {
            String failed = resp.items().stream()
                    .filter(it -> it.error() != null)
                    .map(it -> it.id() + ":" + it.error().reason())
                    .reduce((a, b) -> a + ", " + b)
                    .orElse("unknown");
            throw new IOException("ES bulk partial failures: " + failed);
        }
    }

    public record ItemDoc(long itemId, float[] vec) {}

    private static List<Double> toList(float[] v) {
        var out = new ArrayList<Double>(v.length);
        for (float x : v) out.add((double) x);
        return out;
    }
}
