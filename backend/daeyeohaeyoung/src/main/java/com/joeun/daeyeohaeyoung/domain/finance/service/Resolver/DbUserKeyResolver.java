package com.joeun.daeyeohaeyoung.domain.finance.service.Resolver;

import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Primary
@RequiredArgsConstructor
public class DbUserKeyResolver implements UserKeyResolver {

  private final UserRepository userRepository;

  @Override
  @Transactional(readOnly = true)
  public String resolve(Long userId) {
    if (userId == null) throw new IllegalArgumentException("userId null");
    return userRepository.findById(userId)
        .map(User::getUserKey)
        .orElseThrow(() -> new IllegalStateException("userKey 없음"));
  }
}