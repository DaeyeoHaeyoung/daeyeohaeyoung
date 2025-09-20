package com.joeun.daeyeohaeyoung.domain.crypto.controller;

import com.joeun.daeyeohaeyoung.domain.crypto.dto.UserKeyRegisterRequest;
import com.joeun.daeyeohaeyoung.domain.crypto.dto.UserKeyRegisterResponse;
import com.joeun.daeyeohaeyoung.domain.crypto.service.UserPublicKeyService;
import com.joeun.daeyeohaeyoung.domain.crypto.web.CryptoCode;
import com.joeun.daeyeohaeyoung.domain.rental.api.RentalApi;
import com.joeun.daeyeohaeyoung.domain.rental.dto.PickupScanResponse;
import com.joeun.daeyeohaeyoung.domain.rental.dto.RentalResponse;
import com.joeun.daeyeohaeyoung.domain.rental.dto.SignCommitRequest;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Tag(name = "키 관리 API", description = "사용자 공개키 등록/조회")
@RestController
@RequestMapping("/api/keys")
@RequiredArgsConstructor
public class UserKeyController {

    private final UserPublicKeyService service;

    @Operation(summary = "사용자 공개키 등록", description = "RSA-PSS(SHA-256) 공개키(SPKI PEM)를 등록합니다.")
    @PostMapping("/register")
    public ApiResponse<UserKeyRegisterResponse> register(
            @RequestBody UserKeyRegisterRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails.getId();
        UserKeyRegisterResponse res = service.register(userId, request);
        return ApiResponse.ok(CryptoCode.REGISTER_USER_KEY, res);
    }

}
