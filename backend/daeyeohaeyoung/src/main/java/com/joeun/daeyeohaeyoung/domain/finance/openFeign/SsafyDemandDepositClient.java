package com.joeun.daeyeohaeyoung.domain.finance.openFeign;

import com.joeun.daeyeohaeyoung.domain.finance.dto.Transfer.TransferRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Transfer.TransferResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
    name = "ssafyDemandDepositClient",
    url = "${ssafy.base-url}",
    path = "${ssafy.prefix.demand-deposit}",
    configuration = com.joeun.daeyeohaeyoung.global.config.FeignConfig.class
)
public interface SsafyDemandDepositClient {

  // prefix + path를 합쳐서 사용 (placeholder 지원)
  @PostMapping("${ssafy.paths.demand-deposit.transfer:/updateDemandDepositAccountTransfer}")
  TransferResponse transfer(@RequestBody TransferRequest request);
}