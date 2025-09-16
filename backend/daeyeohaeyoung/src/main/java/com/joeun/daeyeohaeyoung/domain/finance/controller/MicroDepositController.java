package com.joeun.daeyeohaeyoung.domain.finance.controller;

import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.MicroDepositRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.MicroDepositResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.VerifyMicroDepositRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.VerifyMicroDepositResponse;
import com.joeun.daeyeohaeyoung.domain.finance.service.MicroDepositService;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.apache.coyote.BadRequestException;
import org.springframework.data.crossstore.ChangeSetPersister.NotFoundException;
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
      @RequestBody @Valid MicroDepositRequest request
  ) {

    // 권한: SYSTEM만 허용(실제는 Spring Security에서 ROLE 체크)
    String actor = "SYSTEM";
    MicroDepositResponse res = service.create(request, actor);
    return ResponseEntity.ok(res);
  }

  @PostMapping("/verify")
  public ResponseEntity<VerifyMicroDepositResponse> verify(
      @RequestBody @Valid VerifyMicroDepositRequest request
  ) {
    // 권한 체크는 Security에서 (SYSTEM/RENTER 등)
    VerifyMicroDepositResponse res = service.verify(request);
    return ResponseEntity.ok(res); // 항상 200 + { "data": ... }
  }

  /** 공용 래퍼 */
  @Getter @AllArgsConstructor(staticName = "of")
  static class DataWrapper<T> { private final T data; }

}