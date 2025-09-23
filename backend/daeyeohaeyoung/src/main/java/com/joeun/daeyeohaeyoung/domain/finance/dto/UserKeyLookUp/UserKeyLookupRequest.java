package com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UserKeyLookupRequest {
  @NotBlank
  @Email
  private String email;

  public UserKeyLookupRequest(String email){
    this.email = email;
  }
}