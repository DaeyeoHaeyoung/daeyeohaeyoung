package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
public class OpenAccountAuthResponse {

  @Data public static class Header {
    private String responseCode;
    private String responseMessage;
  }
  @Data public static class Rec {
    private String transactionUniqueNo;
    private String accountNo;
  }

  @JsonProperty("Header")  // ✅ 대문자 키
  private Header header;

  @JsonProperty("REC")     // ✅ 대문자 키
  private Rec rec;

  public boolean isSuccess() { return header != null && "H0000".equals(header.getResponseCode()); }
  public String getTransactionUniqueNo() { return rec != null ? rec.getTransactionUniqueNo() : null; }
}