package com.joeun.daeyeohaeyoung.domain.finance.service.mock;

import org.springframework.stereotype.Component;

@Component
public class MockAccountResolver {
  // payerUserId -> 출금계좌번호/유저키를 단순 매핑 (실서비스에선 DB조회)
  public String resolveWithdrawalAccountNo(Long payerUserId) {
    // 임의 규칙
    if (payerUserId == null) throw new IllegalArgumentException("payerUserId null");
    return "0016174648358792";
  }
  public String resolveUserKey(Long payerUserId) {
    // SSAFY userKey (출금 주체)
    return "2695628f-11a1-41e8-b533-9ae19e0658ec";
  }
}