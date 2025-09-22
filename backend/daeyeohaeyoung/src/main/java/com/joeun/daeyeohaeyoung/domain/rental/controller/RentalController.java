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

import static com.joeun.daeyeohaeyoung.domain.rental.web.RentalCode.GET_JSON_SNAPSHOT;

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
//        Long userId = userDetails.getId();
        Long userId = 1L;
        RentalResponse res = rentalService.submitSignature(rentalId, request, userId);
        return ApiResponse.ok(RentalCode.SIGNED_ACTIVATED, res);
    }

    @PostMapping("/draft")
    @Override
    public ApiResponse<SellerDraftResponse> createDraft(
            @RequestBody SellerDraftRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails

    ) {
        Long sellerId = userDetails.getId();
        SellerDraftResponse res = rentalService.createDraft(request, sellerId);
        return ApiResponse.ok(RentalCode.DRAFT_CREATED, res);
    }
    @GetMapping("/{rentalId}/contract/payload")
    @Override
    public ApiResponse<ContractPayloadResponse> getContractPayload(
            @PathVariable Long rentalId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails.getId();
        ContractPayloadResponse res = rentalService.getContractPayload(rentalId, userId);
        return ApiResponse.ok(GET_JSON_SNAPSHOT, res);
    }

}
