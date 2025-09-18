package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class VerifyMicroDepositResponse {
  private DataBody data;

  @Data
  @AllArgsConstructor
  public static class DataBody {
    private String accountNoMasked;  // "001****51239"
    private String status;           // "VERIFIED" | "FAILED"
    private String externalTxId;     // SSAFY REC.transactionUniqueNo
    private Instant verifiedAt;      // VERIFIED면 timestamp, 아니면 null

    private String errorMessage;      // SSAFY 오류 메시지
  }
}