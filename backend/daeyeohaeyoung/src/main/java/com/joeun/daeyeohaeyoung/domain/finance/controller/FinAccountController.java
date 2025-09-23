package com.joeun.daeyeohaeyoung.domain.finance.controller;

import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.AccountBalanceDto;
import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.TransactionListDto;
import com.joeun.daeyeohaeyoung.domain.finance.service.FinAccountService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/fin")
@RequiredArgsConstructor
public class FinAccountController {

  private final FinAccountService finAccountService;

  @GetMapping("/accounts/{accountNo}/balance")
  public AccountBalanceDto getBalance(
      @PathVariable String accountNo,
      @RequestParam String userKey
  ) {
    return finAccountService.inquireBalance(userKey, accountNo);
  }

  @GetMapping("/accounts/{accountNo}/transactions")
  public TransactionListDto getTransactions(
      @PathVariable String accountNo,
      @RequestParam String userKey,
      @RequestParam(defaultValue = "false") boolean asDateTime
  ) {
    // startDate, endDate, orderByType 모두 내부에서 고정값 사용
    return finAccountService.inquireHistory(
        userKey,
        accountNo,
        "20250601",   // startDate 고정
        "20251123",   // endDate 고정
        "A",          // 전체 거래
        "DESC",       // 최신순
        asDateTime
    );
  }
}
