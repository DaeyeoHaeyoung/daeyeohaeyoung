package com.joeun.daeyeohaeyoung.domain.recommend.util;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;

public final class VectorIO {
    private VectorIO(){}
    public static byte[] toBytes(float[] v) {
        ByteBuffer buf = ByteBuffer.allocate(v.length * 4).order(ByteOrder.LITTLE_ENDIAN);
        for (float x : v) buf.putFloat(x);
        return buf.array();
    }
    public static float[] fromBytes(byte[] b, int dim) {
        if (b == null) return null;
        ByteBuffer buf = ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN);
        float[] v = new float[dim];
        for (int i=0;i<dim;i++) v[i] = buf.getFloat();
        return v;
    }
}

