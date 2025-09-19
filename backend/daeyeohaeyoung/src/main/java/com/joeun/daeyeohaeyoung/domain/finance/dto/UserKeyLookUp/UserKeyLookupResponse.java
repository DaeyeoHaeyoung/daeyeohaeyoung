package com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserKeyLookupResponse {
  private String userKey;      // 성공 시 값, 실패 시 null
  private String errorMessage;  // 실패 시 메시지, 성공 시 null

}