package com.joeun.daeyeohaeyoung.domain.finance.openFeign;

import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.AccountAuthEnvelope;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.CheckAuthcodeResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.OpenAccountAuthResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
    name = "ssafyAccountAuthClient",
    url  = "${ssafy.base-url}",
    path = "${ssafy.prefix.account-auth}",
    configuration = com.joeun.daeyeohaeyoung.global.config.FeignConfig.class
)
public interface SsafyAccountAuthClient {

  @PostMapping("${ssafy.paths.account-auth.open-account-auth:/openAccountAuth}")
  OpenAccountAuthResponse openAccountAuth(@RequestBody AccountAuthEnvelope payload);

  @PostMapping("${ssafy.paths.account-auth.check-auth-code:/checkAuthCode}")
  CheckAuthcodeResponse checkAuthCode(@RequestBody AccountAuthEnvelope payload);

}