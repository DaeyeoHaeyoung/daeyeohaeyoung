package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class CheckAuthcodeResponse {

  @Data
  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class Header {
    private String responseCode;
    private String responseMessage;
  }
  @Data
  @JsonIgnoreProperties(ignoreUnknown = true)
  public static class Rec {
    @JsonProperty("status")
    private String status; // "SUCCESS" | "FAIL" 등

    @JsonProperty("transactionUniqueNo")
    private String transactionUniqueNo; // 예: "7"  (숫자로 와도 String으로 바인딩 가능)

    @JsonProperty("accountNo")
    private String accountNo; // 예: "0011214764051239"
  }

  @JsonProperty("Header")
  private Header header;

  @JsonProperty("REC")
  private Rec rec;

  public boolean isSuccess() { return header != null && "H0000".equals(header.getResponseCode()); }
}