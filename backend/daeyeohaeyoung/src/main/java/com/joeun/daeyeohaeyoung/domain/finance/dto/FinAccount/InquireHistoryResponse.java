package com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount;


import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InquireHistoryResponse {

  @Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
  public static class Header {
    private String responseCode;
    private String responseMessage;
    private String apiName;
    private String transmissionDate;
    private String transmissionTime;
    private String institutionCode;
    private String apiKey;
    private String apiServiceCode;
    private String institutionTransactionUniqueNo;
  }

  @Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
  public static class TxItem {
    private String transactionUniqueNo;
    private String transactionDate;         // YYYYMMDD
    private String transactionTime;         // HHmmss
    private String transactionType;         // 1/2/A...
    private String transactionTypeName;     // 입금/출금/출금(이체)...
    private String transactionAccountNo;
    private String transactionBalance;
    private String transactionAfterBalance;
    private String transactionSummary;
    private String transactionMemo;
  }

  @Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
  public static class Rec {
    private String totalCount;
    private List<TxItem> list;
  }

  @JsonProperty("Header")
  private Header header;

  @JsonProperty("REC")
  private Rec rec;
}