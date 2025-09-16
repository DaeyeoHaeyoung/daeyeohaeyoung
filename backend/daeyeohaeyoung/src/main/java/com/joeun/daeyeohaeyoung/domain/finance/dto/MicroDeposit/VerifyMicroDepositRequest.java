package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class VerifyMicroDepositRequest {
  @NotBlank
  private String authCode; // 사용자가 거래내역에서 확인한 코드(예: "1234")
}