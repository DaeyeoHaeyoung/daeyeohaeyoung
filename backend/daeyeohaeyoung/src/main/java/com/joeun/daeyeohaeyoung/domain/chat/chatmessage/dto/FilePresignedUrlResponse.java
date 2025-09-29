package com.joeun.daeyeohaeyoung.domain.chat.chatmessage.dto;

import lombok.Builder;

public record FilePresignedUrlResponse(
    String presignedUrl,
    String fileUrl
) {
    @Builder
    public FilePresignedUrlResponse(
        String presignedUrl,
        String fileUrl
    ) {
        this.presignedUrl = presignedUrl;
        this.fileUrl = fileUrl;
    }
}
