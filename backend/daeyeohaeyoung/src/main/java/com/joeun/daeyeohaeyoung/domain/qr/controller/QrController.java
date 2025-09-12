package com.joeun.daeyeohaeyoung.domain.qr.controller;


import com.joeun.daeyeohaeyoung.domain.qr.api.QrApi;
import com.joeun.daeyeohaeyoung.domain.qr.dto.PickupQrIssueRequest;
import com.joeun.daeyeohaeyoung.domain.qr.dto.QrIssueResponse;
import com.joeun.daeyeohaeyoung.domain.qr.service.QrCommandService;
import com.joeun.daeyeohaeyoung.domain.qr.web.QrCode;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import jakarta.validation.Valid;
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
    public ApiResponse<QrIssueResponse> issuePickupQr(@RequestBody @Valid PickupQrIssueRequest req) {
        Long sellerId = 1L; // TODO: 인증 연동 후 대체
        QrIssueResponse data = qrCommandService.issuePickupQr(sellerId, req);
        return ApiResponse.ok(QrCode.CREATE_RENTAL_QR, data);
    }
}