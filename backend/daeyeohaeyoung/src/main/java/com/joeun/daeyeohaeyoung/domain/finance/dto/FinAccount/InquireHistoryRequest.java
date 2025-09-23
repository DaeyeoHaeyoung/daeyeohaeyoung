package com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount;


import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import lombok.*;

@Getter
@Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InquireHistoryRequest {
  @com.fasterxml.jackson.annotation.JsonProperty("Header")
  private ApiHeader Header;

  private String accountNo;
  private String startDate;       // YYYYMMDD
  private String endDate;         // YYYYMMDD
  private String transactionType; // A | 1 | 2 ...
  private String orderByType;     // ASC | DESC
}