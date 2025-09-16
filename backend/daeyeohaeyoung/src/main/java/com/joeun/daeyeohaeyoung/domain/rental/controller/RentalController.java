package com.joeun.daeyeohaeyoung.domain.rental.controller;

import com.joeun.daeyeohaeyoung.domain.file.web.FileCode;
import com.joeun.daeyeohaeyoung.domain.rental.api.RentalApi;
import com.joeun.daeyeohaeyoung.domain.rental.dto.PickupScanResponse;
import com.joeun.daeyeohaeyoung.domain.rental.dto.RentalResponse;
import com.joeun.daeyeohaeyoung.domain.rental.dto.SignCommitRequest;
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
            @RequestParam("token") String token,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails.getId();
        PickupScanResponse res = rentalService.scanPickup(token, userId);
        return ApiResponse.ok(RentalCode.PICKUP_SCANNED, res);
    }

    // 2) 전자서명 제출(presign으로 업로드 후 imageKey만 전달)
    @Override
    @PostMapping("/{rentalId}/sign")
    public ApiResponse<RentalResponse> submitSignature(
            @PathVariable Long rentalId,
            @RequestBody SignCommitRequest req,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails.getId();
        RentalResponse res = rentalService.submitSignature(rentalId, userId, req.imageKey());
        return ApiResponse.ok(RentalCode.SIGNED_ACTIVATED, res);
    }

}
