package com.joeun.daeyeohaeyoung.domain.recommend.service;

import com.joeun.daeyeohaeyoung.domain.recommend.config.RecommendProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ItemVectorizer {

    private final RecommendProperties props;

    public float[] embedItem(long itemId, String title, String name, String description) {
        int d = props.getVectorDim();
        float[] v = new float[d];
        String text = ((title==null?"":title)+" "+(name==null?"":name)+" "+(description==null?"":description)).toLowerCase();

        // 아주 단순한 토크나이저
        String[] toks = text.split("[^\\p{L}\\p{Nd}]+");
        for (String t : toks) {
            if (t.isBlank()) continue;
            int h = t.hashCode();
            int idx = Math.floorMod(h, d);            // 차원 선택
            int sgn = ((h >>> 1) & 1) == 0 ? 1 : -1;  // 부호
            v[idx] += sgn;
        }
        l2normalizeInPlace(v);
        return v;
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

