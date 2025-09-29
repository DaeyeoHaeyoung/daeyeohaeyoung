package com.joeun.daeyeohaeyoung.domain.file.service;

import com.joeun.daeyeohaeyoung.domain.file.exception.FileException;
import com.joeun.daeyeohaeyoung.domain.file.web.FileErrCode;
import com.joeun.daeyeohaeyoung.global.common.PresignResponse;
import com.joeun.daeyeohaeyoung.global.storage.ImageStoragePort;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class FileService {

    private final ImageStoragePort storage;

    // 업로드용 Presigned URL 발급
    public PresignResponse issueUploadPresign(Long userId, String filename) {
        if (userId == null || userId <= 0) {
            throw new FileException(FileErrCode.INVALID_REQUEST, "userId가 유효하지 않습니다.");
        }
        if (filename == null || filename.isBlank()) {
            throw new FileException(FileErrCode.INVALID_REQUEST, "filename이 비어 있습니다.");
        }
        return storage.getUploadPresignedUrl(userId, filename);
    }

    // photoKey → 즉시 보기 URL (개별적 사진 조회 시)
    public String resolvePhotoUrl(String key) {
        if (key == null || key.isBlank()) {
            throw new FileException(FileErrCode.INVALID_REQUEST, "key가 비어 있습니다.");
        }
        return storage.getDownloadPresignedUrl(key);
    }
}