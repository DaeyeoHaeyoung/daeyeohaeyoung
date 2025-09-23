package com.joeun.daeyeohaeyoung.domain.finance.openFeign;

import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.InquireBalanceRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.InquireBalanceResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.InquireHistoryRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.InquireHistoryResponse;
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

  /** 잔액 조회 */
  @PostMapping("${ssafy.paths.demand-deposit.inquire-balance}")
  InquireBalanceResponse inquireBalance(@RequestBody InquireBalanceRequest request);

  /** 거래내역 조회 */
  @PostMapping("${ssafy.paths.demand-deposit.inquire-history}")
  InquireHistoryResponse inquireHistory(@RequestBody InquireHistoryRequest request);

}