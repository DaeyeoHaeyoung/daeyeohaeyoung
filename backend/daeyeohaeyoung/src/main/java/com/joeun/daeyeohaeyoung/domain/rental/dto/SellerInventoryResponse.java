package com.joeun.daeyeohaeyoung.domain.rental.dto;

import java.util.List;

public record SellerInventoryResponse(
        List<ItemBriefDto> available,        // 판매가능(AVAILABLE) 아이템 목록
        List<SellerActiveItemDto> active     // 판매중(= 대여 ACTIVE) + 대여자 이름 포함
) {}