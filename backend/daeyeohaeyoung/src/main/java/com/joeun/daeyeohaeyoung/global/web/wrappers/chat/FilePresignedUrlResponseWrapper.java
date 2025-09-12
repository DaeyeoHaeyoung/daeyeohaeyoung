package com.joeun.daeyeohaeyoung.global.web.wrappers.chat;

import com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto.FilePresignedUrlResponse;
import com.joeun.daeyeohaeyoung.global.web.ApiResponseWrapper;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(name = "FilePresignedUrlResponseWrapper")
public class FilePresignedUrlResponseWrapper extends ApiResponseWrapper<FilePresignedUrlResponse> {
    public FilePresignedUrlResponseWrapper() {
        super("SUCCESS", "성공적으로 처리되었습니다.",
                new FilePresignedUrlResponse("fileKey", "presignedUrl"));
    }
}
