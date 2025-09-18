package com.joeun.daeyeohaeyoung.domain.finance.dto.Hold;

import lombok.Data;

@Data
public class CreateHoldRequest {
  private Long rentalId;
  private Long payerUserId;
  private Long amount;    // > 0
}