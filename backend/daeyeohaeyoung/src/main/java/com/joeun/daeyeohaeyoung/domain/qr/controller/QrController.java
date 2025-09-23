package com.joeun.daeyeohaeyoung.domain.qr.controller;


import com.joeun.daeyeohaeyoung.domain.qr.api.QrApi;
import com.joeun.daeyeohaeyoung.domain.qr.dto.PickupQrIssueRequest;
import com.joeun.daeyeohaeyoung.domain.qr.dto.QrIssueResponse;
import com.joeun.daeyeohaeyoung.domain.qr.dto.ReturnQrIssueRequest;
import com.joeun.daeyeohaeyoung.domain.qr.service.QrCommandService;
import com.joeun.daeyeohaeyoung.domain.qr.web.QrCode;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/qr")
@Validated
public class QrController implements QrApi {

    private final QrCommandService qrCommandService;

    public QrController(QrCommandService qrCommandService) {
        this.qrCommandService = qrCommandService;
    }

    // 픽업 QR 발급 (판매자)
    @Override
    @PostMapping("/pickup")
    public ApiResponse<QrIssueResponse> issuePickupQr(@RequestBody @Valid PickupQrIssueRequest req,
                                                      @AuthenticationPrincipal CustomUserDetails userDetails) {
        Long userId = userDetails.getId();
        QrIssueResponse data = qrCommandService.issuePickupQr(userId, req);
        return ApiResponse.ok(QrCode.CREATE_RENTAL_QR, data);
    }

    @Override
    @PostMapping("/return")
    public ApiResponse<QrIssueResponse> issueReturnQr(
            @Valid @RequestBody ReturnQrIssueRequest req
//            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
//        Long userId = userDetails.getId();
        Long userId = 1L;
        QrIssueResponse res = qrCommandService.issueReturnQrByItem(req.itemId(), userId);
        return ApiResponse.ok(QrCode.RETURN_QR_ISSUED, res);
    }
}