package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import lombok.*;

@JsonInclude(JsonInclude.Include.NON_NULL)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AccountAuthEnvelope {

  @JsonProperty("Header")        // ✅ 대문자 H로 직렬화
  private ApiHeader header;

  private String accountNo;
  private String authText;       // openAccountAuth 때 사용
  private String authCode;       // checkAuthCode 때 사용
}