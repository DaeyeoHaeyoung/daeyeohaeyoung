package com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount;

import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InquireBalanceRequest {
  @com.fasterxml.jackson.annotation.JsonProperty("Header")
  private ApiHeader Header;

  private String accountNo;
}