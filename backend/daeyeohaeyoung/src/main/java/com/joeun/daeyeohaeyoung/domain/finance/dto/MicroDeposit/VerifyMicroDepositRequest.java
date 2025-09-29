package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class VerifyMicroDepositRequest {
  @NotBlank
  private String accountNo;
  @NotBlank
  private String email;
  @NotBlank
  private String authCode;    // 거래내역에서 확인한 4자리 코드 (예: "1234")
}