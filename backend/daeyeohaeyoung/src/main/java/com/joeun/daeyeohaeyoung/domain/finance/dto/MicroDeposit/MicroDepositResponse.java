package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import lombok.AllArgsConstructor;
import lombok.Data;
@Data
@AllArgsConstructor
public class MicroDepositResponse {
  private DataBody data;

  @lombok.Data
  @AllArgsConstructor
  public static class DataBody {
    private String status;          // "PENDING"
    private String accountNoMasked;
    private String companyName;
    private String externalTxId;    // resp.getTransactionUniqueNo()

    private String errorMessage;
  }
}