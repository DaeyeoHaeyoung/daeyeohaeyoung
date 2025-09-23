package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class OpenAccountAuthResponse {

  @Data
  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class Header {
    private String responseCode;
    private String responseMessage;
  }
  @Data
  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class Rec {
    private String transactionUniqueNo;
    private String accountNo;
  }

  @JsonProperty("Header")
  private Header header;

  @JsonProperty("REC")
  private Rec rec;

  public boolean isSuccess() { return header != null && "H0000".equals(header.getResponseCode()); }
  public String getTransactionUniqueNo() { return rec != null ? rec.getTransactionUniqueNo() : null; }
}