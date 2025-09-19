package com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SsafyMemberSearchRequest {
  private String userId; // 이메일 (= 금융망에서 사용자 ID로 사용)
  private String apiKey; // 기관별 발급된 API Key
}
