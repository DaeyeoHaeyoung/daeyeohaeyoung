package com.joeun.daeyeohaeyoung.domain.recommend.util;

public final class Vectors {
    private Vectors(){}

    public static void addScaled(float[] dst, float scale, float[] src) {
        for (int k=0; k<dst.length; k++) dst[k] += scale * src[k];
    }
    public static void scale(float[] v, float a) {
        for (int k=0; k<v.length; k++) v[k] *= a;
    }
    public static void normalizeL2(float[] v) {
        double n=0; for (float x : v) n += x*x;
        n = Math.sqrt(Math.max(1e-12, n));
        for (int k=0; k<v.length; k++) v[k] = (float)(v[k]/n);
    }
    public static float dot(float[] a, float[] b) {
        float s=0; for (int k=0; k<a.length; k++) s+=a[k]*b[k]; return s;
    }
    public static void sub(float[] out, float[] a, float[] b) {
        for (int k=0; k<out.length; k++) out[k] = a[k] - b[k];
    }
}
