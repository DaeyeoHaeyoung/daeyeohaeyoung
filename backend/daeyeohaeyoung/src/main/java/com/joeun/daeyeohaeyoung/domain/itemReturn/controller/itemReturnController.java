package com.joeun.daeyeohaeyoung.domain.itemReturn.controller;

import com.joeun.daeyeohaeyoung.domain.itemReturn.api.ReturnApi;
import com.joeun.daeyeohaeyoung.domain.itemReturn.dto.ReturnConfirmResponse;
import com.joeun.daeyeohaeyoung.domain.itemReturn.dto.ReturnQrConfirmRequest;
import com.joeun.daeyeohaeyoung.domain.itemReturn.service.ReturnCommandService;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import com.joeun.daeyeohaeyoung.domain.itemReturn.web.ReturnCode;
import io.swagger.v3.oas.annotations.Parameter;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/return")
public class itemReturnController implements ReturnApi {
    private final ReturnCommandService returnCommandService;

    @PostMapping("/return/scan")
    public ApiResponse<ReturnConfirmResponse> confirmReturn(
            @Valid @RequestBody ReturnQrConfirmRequest req,
            @Parameter(hidden = true) @AuthenticationPrincipal CustomUserDetails user
    ) {
        Long userId = user.getId();
        ReturnConfirmResponse res = returnCommandService.confirmReturnFromQr(req.token(), userId);
        return ApiResponse.ok(ReturnCode.RETURN_CONFIRMED, res);
    }

}
