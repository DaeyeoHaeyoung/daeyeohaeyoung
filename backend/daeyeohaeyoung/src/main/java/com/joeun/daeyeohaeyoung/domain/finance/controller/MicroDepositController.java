package com.joeun.daeyeohaeyoung.domain.finance.controller;

import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.MicroDepositRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.MicroDepositResponse;
import com.joeun.daeyeohaeyoung.domain.finance.service.MicroDepositService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/bank-verifications/micro-deposits")
public class MicroDepositController {

  private final MicroDepositService service;

  @PostMapping
  public ResponseEntity<MicroDepositResponse> create(
      @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey,
      @RequestBody @Valid MicroDepositRequest request
  ) {
    if (idempotencyKey == null || idempotencyKey.isBlank()) {
      return ResponseEntity.badRequest().build(); // 명세: 필수 권장 → 여기선 400으로 강제
    }
    // 권한: SYSTEM만 허용(실제는 Spring Security에서 ROLE 체크)
    String actor = "SYSTEM";
    MicroDepositResponse res = service.create(request, idempotencyKey, actor);
    return ResponseEntity.ok(res);
  }
}