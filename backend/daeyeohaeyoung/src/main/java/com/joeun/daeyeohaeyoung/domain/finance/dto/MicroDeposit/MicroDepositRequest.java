package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class MicroDepositRequest {
  @NotNull
  private Long userId;

  @NotBlank
  private String accountNo;         // 숫자만, 하이픈 제거 형태

  private String companyName;       // 기본값: "SSAFY"

  @Min(1)
  private Integer expireMinutes;    // 기본 60 (null이면 서비스에서 60으로)
}