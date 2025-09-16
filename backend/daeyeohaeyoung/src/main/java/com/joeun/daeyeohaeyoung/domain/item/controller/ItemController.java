package com.joeun.daeyeohaeyoung.domain.item.controller;

import com.joeun.daeyeohaeyoung.domain.item.api.ItemApi;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemCreateRequest;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemResponse;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemUpdateRequest;
import com.joeun.daeyeohaeyoung.domain.item.service.ItemService;
import com.joeun.daeyeohaeyoung.domain.item.web.ItemCode;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api/items")
@RequiredArgsConstructor
public class ItemController implements ItemApi {

    private final ItemService itemService;
    @Override
    @PostMapping
    public ApiResponse<ItemResponse> createItem(
            @Valid @RequestBody ItemCreateRequest req, @AuthenticationPrincipal CustomUserDetails userDetails
            ) {
        Long userId = userDetails.getId();
        ItemResponse data = itemService.create(userId, req);
        return ApiResponse.ok(ItemCode.CREATE_ITEM, data);
    }

    @Override
    @GetMapping("/{id}")
    public ApiResponse<ItemResponse> getItem(@PathVariable Long id) {
        return ApiResponse.ok(ItemCode.DETAIL_ITEM,itemService.get(id));
    }

    @Override
    @PatchMapping("/{id}")
    public ApiResponse<ItemResponse> updateItem(
            @PathVariable Long id,
            @Valid @RequestBody ItemUpdateRequest req,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails.getId();
        return ApiResponse.ok(ItemCode.UPDATE_ITEM, itemService.update(id, userId, req));
    }

    @Override
    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteItem(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails.getId();
        itemService.delete(id, userId);
        return ApiResponse.ok(ItemCode.DELETE_ITEM);
    }
}