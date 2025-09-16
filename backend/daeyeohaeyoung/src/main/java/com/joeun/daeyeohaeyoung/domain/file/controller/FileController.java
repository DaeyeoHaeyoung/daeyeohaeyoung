package com.joeun.daeyeohaeyoung.domain.file.controller;


import com.joeun.daeyeohaeyoung.domain.file.dto.PhotoUrlResponse;
import com.joeun.daeyeohaeyoung.domain.file.dto.UploadPresignRequest;
import com.joeun.daeyeohaeyoung.domain.file.web.FileCode;
import com.joeun.daeyeohaeyoung.global.common.PresignResponse;
import com.joeun.daeyeohaeyoung.global.storage.ImageStoragePort;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/files")
public class FileController {

    private final ImageStoragePort storage;

    // 업로드용 presigned URL
    @PostMapping("/presign-upload")
    public ApiResponse presignUpload(@RequestBody UploadPresignRequest req) {
        PresignResponse ans = storage.getUploadPresignedUrl(req.userId(), req.filename());
        return ApiResponse.ok(FileCode.PRESIGN_UPLOAD_ISSUED, ans);
    }

    // 저장된 key -> 바로 표시 가능한 URL
    public ApiResponse<PhotoUrlResponse> resolvePhotoUrl(@RequestParam String key) {
        String url = storage.getDownloadPresignedUrl(key);
        return ApiResponse.ok(FileCode.PHOTO_URL_ISSUED, new PhotoUrlResponse(key, url));
    }
}