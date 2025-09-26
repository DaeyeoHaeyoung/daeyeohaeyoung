package com.joeun.daeyeohaeyoung.domain.recommend.service;

import ai.djl.repository.zoo.Criteria;
import ai.djl.repository.zoo.ZooModel;
import com.joeun.daeyeohaeyoung.domain.recommend.config.RecommendProperties;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ItemVectorizer {

    private final RecommendProperties props;
    private ZooModel<EmbeddingInput, float[]> embeddingModel;
    private float[][] projection; // d_model -> props.getVectorDim()

    @PostConstruct
    void load() throws Exception {
        // 1) 모델 로드 (예: multilingual-e5-small)
        Criteria<EmbeddingInput, float[]> criteria = Criteria.builder()
                .setTypes(EmbeddingInput.class, float[].class)
                .optEngine("PyTorch") // 또는 "OnnxRuntime"
                .optModelUrls("djl://ai.djl.huggingface/sentence-transformers/intfloat/multilingual-e5-small")
                .build();
        embeddingModel = criteria.loadModel();

        // 2) 랜덤 투영 행렬 준비 (384 -> 64) — 이후 고정 seed로 재사용
        int src = 384, dst = props.getVectorDim(); // e5-small 차원은 384
        projection = randomGaussianProjection(src, dst, 42);
    }

    @PreDestroy
    void close() { if (embeddingModel != null) embeddingModel.close(); }

    public float[] embedItem(long itemId, String title, String name, String description) {
        String text = buildPassage(title, name, description);
        try (var predictor = embeddingModel.newPredictor()) {
            // E5는 prefix 규칙: query엔 "query: ", 문서엔 "passage: "
            var input = new EmbeddingInput("passage: " + text);
            float[] emb = predictor.predict(input); // 384-d
            l2normalizeInPlace(emb);

            // 64차원으로 투영
            float[] vec64 = project(emb, projection);
            l2normalizeInPlace(vec64);
            return vec64;
        } catch (Exception e) {
            // 실패 시 안전한 fallback
            return fallbackRandom(itemId, props.getVectorDim());
        }
    }

    // ===== helpers =====

    private static String buildPassage(String title, String name, String desc) {
        StringBuilder sb = new StringBuilder();
        if (title != null && !title.isBlank()) sb.append(title).append("。");
        if (name != null && !name.isBlank()) sb.append(name).append("。");
        if (desc != null && !desc.isBlank()) sb.append(desc);
        return sb.toString();
    }

    private static void l2normalizeInPlace(float[] v) {
        double norm = 0; for (float x: v) norm += x*x;
        norm = Math.sqrt(Math.max(norm, 1e-12));
        for (int i=0;i<v.length;i++) v[i] /= (float)norm;
    }

    private static float[] project(float[] src, float[][] W) { // [src] x [src, dst] -> [dst]
        int dst = W[0].length, s = src.length;
        float[] out = new float[dst];
        for (int j=0;j<dst;j++) {
            double acc = 0;
            for (int i=0;i<s;i++) acc += src[i]*W[i][j];
            out[j] = (float)acc;
        }
        return out;
    }

    private static float[][] randomGaussianProjection(int src, int dst, long seed) {
        var r = new java.util.Random(seed);
        float[][] W = new float[src][dst];
        double scale = 1.0/Math.sqrt(dst);
        for (int i=0;i<src;i++) for (int j=0;j<dst;j++)
            W[i][j] = (float)(r.nextGaussian()*scale);
        return W;
    }

    private static float[] fallbackRandom(long key, int d) {
        var r = new java.util.Random(key);
        float[] v = new float[d];
        for (int i=0;i<d;i++) v[i] = (float)(r.nextGaussian()*0.01);
        l2normalizeInPlace(v);
        return v;
    }

    // 간단한 입력 래퍼 (필요 시 커스텀)
    public static class EmbeddingInput {
        public final String text;
        public EmbeddingInput(String t){ this.text=t; }
        public String getText(){ return text; }
    }
}

