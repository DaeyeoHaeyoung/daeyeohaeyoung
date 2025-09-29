package com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount;

import java.math.BigDecimal;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor @AllArgsConstructor @Builder
public class AccountBalanceDto {
  private String currency;     // "KRW"
  private BigDecimal balance;  // 100000000
}