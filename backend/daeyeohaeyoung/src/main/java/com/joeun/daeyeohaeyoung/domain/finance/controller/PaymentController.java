package com.joeun.daeyeohaeyoung.domain.finance.controller;

import com.joeun.daeyeohaeyoung.domain.finance.dto.Hold.CreateHoldRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Hold.CreateHoldResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.LateFee.LateFeeBatchResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Release.ReleaseBatchResponse;
import com.joeun.daeyeohaeyoung.domain.finance.service.PaymentService;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
public class PaymentController {

  private final PaymentService paymentService;

  @PostMapping("/holds")
  public CreateHoldResponse createHold(
      @RequestBody CreateHoldRequest body
  ) {
    return paymentService.createHold(body);
  }

  @PostMapping("/releases")
  public ReleaseBatchResponse release() {
    return paymentService.releaseAllDue();
  }

  @PostMapping("/late-fee")
  public LateFeeBatchResponse chargeAllLateFees(){
    return paymentService.chargeAllOverdueLateFees();
  }

  /** 공용 래퍼 */
  @Getter
  @AllArgsConstructor(staticName = "of")
  static class DataWrapper<T> { private final T data; }


}