package com.joeun.daeyeohaeyoung.domain.user.service;

import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.entity.UserReliability;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserReliabilityRepository;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import java.math.BigDecimal;
import java.util.NoSuchElementException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class UserReliabilityService {

  private final UserRepository userRepository;
  private final UserReliabilityRepository reliabilityRepository;

  private static final BigDecimal MIN = new BigDecimal("33.0");
  private static final BigDecimal MAX = new BigDecimal("42.0");
  private static final BigDecimal W_RENTAL = new BigDecimal("0.10");
  private static final BigDecimal W_LEND   = new BigDecimal("0.20");
  private static final BigDecimal W_LATE   = new BigDecimal("0.50");

  public void ensureCreated(Long userId) {
    reliabilityRepository.findByUser_Id(userId).orElseGet(() -> {
      User user = userRepository.findById(userId)
          .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
      return reliabilityRepository.save(UserReliability.createFor(user));
    });
  }

  /** 대여자: 빌리기 시작 */
  public void onBorrowStarted(Long userId) {
    reliabilityRepository.adjustTemp(userId, W_RENTAL, MIN, MAX);
    reliabilityRepository.incRentalCount(userId);
  }

  /** 대여자: 정상 반납 */
  public void onBorrowReturned(Long userId) {
    reliabilityRepository.adjustTemp(userId, W_RENTAL, MIN, MAX);
    reliabilityRepository.incRentalCount(userId);
  }

  /** 소유자: 내 물건 정상 반납 */
  public void onLendReturned(Long ownerUserId) {
    reliabilityRepository.adjustTemp(ownerUserId, W_LEND, MIN, MAX);
    reliabilityRepository.incLendCount(ownerUserId);
  }

  /** 연체 발생(연체료 대상 확정) */
  public void onLateOccurred(Long userId) {
    reliabilityRepository.adjustTemp(userId, W_LATE.negate(), MIN, MAX); // 음수
    reliabilityRepository.incLateCount(userId);
  }

  private UserReliability createFor(Long userId) {
    User user = userRepository.findById(userId)
        .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
    return reliabilityRepository.save(UserReliability.createFor(user));
  }

  public BigDecimal getReliabilityTemp(Long userId) {
    if (userId == null) throw new IllegalArgumentException("userId must not be null");

    return reliabilityRepository.findReliabilityTempByUserId(userId)
        .orElseThrow(() -> new NoSuchElementException("user reliability not found for userId=" + userId));
  }

}