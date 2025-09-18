package com.joeun.daeyeohaeyoung.domain.finance.dto.Transfer;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class TransferRequest {

  @JsonProperty("Header")
  private ApiHeader Header;
  private String depositAccountNo;
  private String depositTransactionSummary;
  private Long transactionBalance;
  private String withdrawalAccountNo;
  private String withdrawalTransactionSummary;

  @Data
  @Builder
  public static class Header {
    private String apiName;
    private String transmissionDate;
    private String transmissionTime;
    private String institutionCode;
    private String fintechAppNo;
    private String apiServiceCode;
    private String institutionTransactionUniqueNo;
    private String apiKey;
    private String userKey;
  }
}