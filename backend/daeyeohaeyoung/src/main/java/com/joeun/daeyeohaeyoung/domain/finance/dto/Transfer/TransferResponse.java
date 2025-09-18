package com.joeun.daeyeohaeyoung.domain.finance.dto.Transfer;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import lombok.Data;

@Data
public class TransferResponse {
  @JsonProperty("Header")
  private Header Header;
  @JsonProperty("REC")
  private List<Rec> REC;

  @Data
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

  @Data
  public static class Rec {
    private Long transactionUniqueNo;
    private String accountNo;
    private String transactionDate;
    private String transactionType;
    private String transactionTypeName;
    private String transactionAccountNo;
  }
}