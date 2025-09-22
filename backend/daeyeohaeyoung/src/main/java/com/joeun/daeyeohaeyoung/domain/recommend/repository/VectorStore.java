package com.joeun.daeyeohaeyoung.domain.recommend.repository;

public interface VectorStore {
    float[] getUserVector(long userId, int dim);
    void    setUserVector(long userId, float[] vec);

    float[] getItemVector(long itemId, int dim);
    void    applyItemDelta(long itemId, float[] delta);

    long    sampleNegativeItem(long userId);
    boolean userHasInteracted(long userId, long itemId);
}
