package com.joeun.daeyeohaeyoung.global.storage;

import com.joeun.daeyeohaeyoung.global.common.PresignResponse;

public interface ImageStoragePort {
    PresignResponse getUploadPresignedUrl(Long userId, String fileName);
    String getDownloadPresignedUrl(String key);
}