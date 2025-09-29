package com.joeun.daeyeohaeyoung.domain.user.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(
    name = "user_reliability",
    uniqueConstraints = { // 유저당 1행을 강제하려면 추가
        @UniqueConstraint(name = "uk_user_reliability_user", columnNames = "user_id")
    },
    indexes = {
        @Index(name = "idx_reliability_late", columnList = "late_count"),
        @Index(name = "idx_reliability_temp", columnList = "reliability_temp")
    }
)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserReliability {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(optional = false, fetch = FetchType.LAZY)
  @JoinColumn(name = "user_id", nullable = false,
      foreignKey = @ForeignKey(name = "fk_reliability_user"))
  private User user;

  @Column(name = "rental_count", nullable = false)   // ← 명시
  private int rentalCount;

  @Column(name = "lend_count", nullable = false)     // ← 명시
  private int lendCount;

  @Column(name = "late_count", nullable = false)     // ← 명시
  private int lateCount;

  @Column(name = "reliability_temp", nullable = false, precision = 4, scale = 1) // ← 명시
  private BigDecimal reliabilityTemp;

  // 엔터티에서는 BASE_TEMP만 남기고 나머지 상수는 제거(현재 미사용)
  private static final BigDecimal BASE_TEMP = new BigDecimal("36.5");

  @Builder
  private UserReliability(User user) {
    this.user = user;
    this.rentalCount = 0;
    this.lendCount = 0;
    this.lateCount = 0;
    this.reliabilityTemp = BASE_TEMP;
  }

  public static UserReliability createFor(User user) {
    return UserReliability.builder().user(user).build();
  }

  @PrePersist
  private void prePersist() {
    if (this.reliabilityTemp == null) this.reliabilityTemp = BASE_TEMP;
  }
}