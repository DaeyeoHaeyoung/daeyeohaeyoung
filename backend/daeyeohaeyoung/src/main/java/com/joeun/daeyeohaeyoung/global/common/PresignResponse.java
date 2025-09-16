package com.joeun.daeyeohaeyoung.global.common;

import lombok.Builder;

@Builder
public record PresignResponse(String key, String url) {}