package com.joeun.daeyeohaeyoung.domain.finance.dto.Hold;

import lombok.Builder;
import lombok.Data;

@Data @Builder
public class CreateHoldRequest {
  private Long rentalId;
  private Long payerUserId;
  private Long amount;    // > 0
}