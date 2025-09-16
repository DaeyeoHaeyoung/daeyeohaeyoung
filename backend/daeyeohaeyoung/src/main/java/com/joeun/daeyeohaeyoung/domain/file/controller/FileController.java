package com.joeun.daeyeohaeyoung.domain.file.controller;


import com.joeun.daeyeohaeyoung.domain.file.dto.PhotoUrlResponse;
import com.joeun.daeyeohaeyoung.domain.file.dto.UploadPresignRequest;
import com.joeun.daeyeohaeyoung.domain.file.service.FileService;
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

    private final FileService fileService;

    // 업로드용 presigned URL
    @PostMapping("/presign-upload")
    public ApiResponse<PresignResponse> presignUpload(@RequestBody UploadPresignRequest req) {
        PresignResponse out = fileService.issueUploadPresign(req.userId(), req.filename());
        return ApiResponse.ok(FileCode.PRESIGN_UPLOAD_ISSUED, out);
    }

    // 저장된 key -> 바로 표시 가능한 URL
    @GetMapping("/photo-url")
    public ApiResponse<PhotoUrlResponse> resolvePhotoUrl(@RequestParam String key) {
        String url = fileService.resolvePhotoUrl(key);
        return ApiResponse.ok(FileCode.PHOTO_URL_ISSUED, new PhotoUrlResponse(key, url));
    }
}