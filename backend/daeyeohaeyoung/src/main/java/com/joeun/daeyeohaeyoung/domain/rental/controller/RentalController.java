package com.joeun.daeyeohaeyoung.domain.rental.controller;

import com.joeun.daeyeohaeyoung.domain.file.web.FileCode;
import com.joeun.daeyeohaeyoung.domain.rental.api.RentalApi;
import com.joeun.daeyeohaeyoung.domain.rental.dto.*;
import com.joeun.daeyeohaeyoung.domain.rental.service.RentalService;
import com.joeun.daeyeohaeyoung.domain.rental.web.RentalCode;
import com.joeun.daeyeohaeyoung.global.common.PresignResponse;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/rentals")
public class RentalController implements RentalApi {

    private final RentalService rentalService;

    // 1) 픽업 QR 스캔
    @Override
    @PostMapping("/pickup/scan")
    public ApiResponse<PickupScanResponse> scanPickup(
            @RequestBody PickupScanRequest req,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails.getId();
        PickupScanResponse res = rentalService.scanPickup(req.token(), userId, req.filename());
        return ApiResponse.ok(RentalCode.DRAFT_CREATED, res);
    }

    // 2) 전자서명 제출(presign으로 업로드 후 imageKey만 전달)
    @Override
    @PostMapping("/{rentalId}/sign")
    public ApiResponse<RentalResponse> submitSignature(
            @PathVariable Long rentalId,
            @RequestBody SignCommitRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails.getId();
        RentalResponse res = rentalService.submitSignature(rentalId, request, userId);
        return ApiResponse.ok(RentalCode.SIGNED_ACTIVATED, res);
    }

    @PostMapping("/draft")
    @Override
    public ApiResponse<SellerDraftResponse> createDraft(
            @RequestBody SellerDraftRequest request
    ) {
//        Long sellerId = userDetails.getId();
        Long sellerId = 1L;
        SellerDraftResponse res = rentalService.createDraft(request, sellerId);
        return ApiResponse.ok(RentalCode.DRAFT_CREATED, res);
    }

}
