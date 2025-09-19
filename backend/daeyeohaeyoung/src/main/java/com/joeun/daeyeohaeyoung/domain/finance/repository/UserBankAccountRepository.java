package com.joeun.daeyeohaeyoung.domain.finance.repository;

import com.joeun.daeyeohaeyoung.domain.finance.entity.UserBankAccount;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserBankAccountRepository extends JpaRepository<UserBankAccount, Long> {
  Optional<UserBankAccount> findByUserId(Long userId);
  Optional<UserBankAccount> findByAccountNo(String accountNo);
}