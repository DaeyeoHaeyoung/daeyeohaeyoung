package com.joeun.daeyeohaeyoung.domain.item.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "위치 정보")
public record Location(
        Double lat,
        Double lng
) {}