package com.joeun.daeyeohaeyoung.domain.finance.dto.Hold;

import lombok.*;

@Data
@NoArgsConstructor      // ← Jackson이 필요로 하는 기본 생성자
@AllArgsConstructor     // ← (선택) 있으면 테스트/생성에 편함
@Builder
public class CreateHoldRequest {
  private Long rentalId;
  private Long payerUserId;
  private Long amount;
}