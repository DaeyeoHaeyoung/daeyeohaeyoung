package com.joeun.daeyeohaeyoung.domain.finance.dto.Hold;

import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.VerifyMicroDepositResponse.DataBody;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CreateHoldResponse {
  private DataBody data;

  @Data
  @AllArgsConstructor
  public static class DataBody {

    private Long holdLedgerId;     // mock: timestamp 기반
    private Long rentalId;
    private Long payerUserId;
    private String purpose;
    private Long amount;
    private String status;         // "POSTED"
    private String externalTxId;   // SSAFY의 institutionTransactionUniqueNo
    private String postedAt;       // ISO8601
    private String createdAt;      // ISO8601

    private String errorMessage;
  }
}