package com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class MicroDepositRequest {

  @NotBlank
  private String accountNo;         // 숫자만, 하이픈 제거 형태

  @NotBlank
  private String email;
}