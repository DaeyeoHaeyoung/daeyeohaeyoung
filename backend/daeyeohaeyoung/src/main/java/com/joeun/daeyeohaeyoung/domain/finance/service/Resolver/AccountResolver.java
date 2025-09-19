package com.joeun.daeyeohaeyoung.domain.finance.service.Resolver;

public interface AccountResolver {
  String resolveWithdrawalAccountNo(Long payerUserId);
  String resolveUserKey(Long payerUserId);
}