package com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
public class SsafyMemberSearchResponse {

  @JsonProperty("userId")
  private String userId;  // 조회한 사용자 ID (= 이메일)

  @JsonProperty("userName")
  private String userName; // 이름

  @JsonProperty("institutionCode")
  private String institutionCode; // 기관 코드

  @JsonProperty("userKey")
  private String userKey; // 금융망에서 발급한 사용자 고유 키

  @JsonProperty("created")
  private String created; // 생성 일시 (ISO-8601)

  @JsonProperty("modified")
  private String modified; // 수정 일시 (ISO-8601)
}