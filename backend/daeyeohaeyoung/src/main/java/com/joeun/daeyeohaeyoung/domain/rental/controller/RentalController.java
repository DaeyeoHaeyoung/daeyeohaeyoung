package com.joeun.daeyeohaeyoung.domain.rental.controller;

import com.joeun.daeyeohaeyoung.domain.rental.api.RentalApi;
import com.joeun.daeyeohaeyoung.domain.rental.dto.*;
import com.joeun.daeyeohaeyoung.domain.rental.service.RentalQueryService;
import com.joeun.daeyeohaeyoung.domain.rental.service.RentalService;
import com.joeun.daeyeohaeyoung.domain.rental.web.RentalCode;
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
    private final RentalQueryService rentalQueryService;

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
    @Override
    @PostMapping("/draft")
    public ApiResponse<SellerDraftResponse> createDraft(
            @RequestBody SellerDraftRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails

    ) {
//        Long sellerId =1L;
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

    @GetMapping("/seller/inventory")
    @Override
    public ApiResponse<?> getSellerInventory(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(value = "section", required = false) String section) {

        Long sellerId = userDetails.getId();
        SellerInventoryResponse full = rentalQueryService.getSellerInventory(sellerId);

        // section 필터링
        if ("available".equalsIgnoreCase(section)) {
            return ApiResponse.ok(RentalCode.SELLER_LIST, full.available());
        }
        if ("active".equalsIgnoreCase(section)) {
            return ApiResponse.ok(RentalCode.SELLER_LIST, full.active());
        }

        // 기본: 전체 반환
        return ApiResponse.ok(RentalCode.SELLER_LIST, full);
    }

    @GetMapping("/renter/rentals")
    @Override
    public ApiResponse<?> getRenterRentals(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(value = "section", required = false) String section) {

        Long renterId = userDetails.getId();
        RenterRentalResponse full = rentalQueryService.getRenterRentals(renterId);

        if ("ongoing".equalsIgnoreCase(section)) {
            return ApiResponse.ok(RentalCode.RENTER_LIST, full.ongoing());
        }
        if ("ended".equalsIgnoreCase(section)) {
            return ApiResponse.ok(RentalCode.RENTER_LIST, full.ended());
        }

        return ApiResponse.ok(RentalCode.RENTER_LIST, full);
    }


}
