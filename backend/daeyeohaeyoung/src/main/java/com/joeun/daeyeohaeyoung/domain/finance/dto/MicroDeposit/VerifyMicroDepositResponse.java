package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class VerifyMicroDepositResponse {
  private DataBody data;

  @lombok.Data
  @AllArgsConstructor
  public static class DataBody {
    private String status;          // "VERIFIED" | "FAILED"
    private String accountNoMasked;
  }
}