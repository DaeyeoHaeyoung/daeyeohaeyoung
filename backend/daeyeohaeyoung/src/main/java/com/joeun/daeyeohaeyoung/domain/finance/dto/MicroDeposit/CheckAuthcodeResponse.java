package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
public class CheckAuthcodeResponse {

  @Data public static class Header {
    private String responseCode;
    private String responseMessage;
  }
  @Data public static class Rec {
    private String accountNo;
  }

  @JsonProperty("Header")
  private Header header;

  @JsonProperty("REC")
  private Rec rec;

  public boolean isSuccess() { return header != null && "H0000".equals(header.getResponseCode()); }
}