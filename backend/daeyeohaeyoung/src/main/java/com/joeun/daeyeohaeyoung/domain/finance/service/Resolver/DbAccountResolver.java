package com.joeun.daeyeohaeyoung.domain.finance.service.Resolver;

import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.finance.entity.UserBankAccount;
import com.joeun.daeyeohaeyoung.domain.finance.repository.UserBankAccountRepository;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Primary // mock 대신 기본 구현체로 사용
@RequiredArgsConstructor
public class DbAccountResolver implements AccountResolver {

  private final UserBankAccountRepository userBankAccountRepository;
  private final UserRepository userRepository;

  @Override
  @Transactional(readOnly = true)
  public String resolveWithdrawalAccountNo(Long payerUserId) {
    if (payerUserId == null) throw new IllegalArgumentException("payerUserId null");

    String accountNo = userBankAccountRepository.findByUserId(payerUserId)
        .map(UserBankAccount::getAccountNo)
        .orElseThrow(() -> new IllegalStateException("기본 출금계좌 없음"));

    if (accountNo == null || accountNo.isBlank()) {
      throw new IllegalStateException("계좌번호가 비어있음");
    }
    return accountNo;
  }


  @Override
  @Transactional(readOnly = true)
  public String resolveUserKey(Long payerUserId) {
    if (payerUserId == null) throw new IllegalArgumentException("payerUserId null");
    return userRepository.findById(payerUserId)
        .map(User::getUserKey) // DB에 저장된 SSAFY userKey
        .orElseThrow(() -> new IllegalStateException("userKey 없음"));
  }
}