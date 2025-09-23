package com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount;

import java.time.LocalDateTime;
import java.util.List;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TransactionListDto {

  @Getter @Setter @NoArgsConstructor
  @AllArgsConstructor @Builder
  public static class Item {
    private String transactionDate;         // YYYYMMDD (asDateTime=false일 때 채움)
    private String transactionTime;         // HHmmss   (asDateTime=false일 때 채움)
    private LocalDateTime transactionDateTime; // asDateTime=true일 때 채움
    private String transactionType;
    private String transactionTypeName;
    private String transactionBalance;
    private String transactionAfterBalance;
    private String transactionSummary;
  }

  private List<Item> list;
}