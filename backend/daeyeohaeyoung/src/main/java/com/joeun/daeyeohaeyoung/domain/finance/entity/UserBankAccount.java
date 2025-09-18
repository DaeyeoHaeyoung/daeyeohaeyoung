package com.joeun.daeyeohaeyoung.domain.finance.entity;

import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "user_bank_accounts",
    uniqueConstraints = @UniqueConstraint(name = "uk_account_no", columnNames = "accountNo"))
public class UserBankAccount {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  /** 어떤 유저의 계좌인지 */
  /*
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
  */
  @Column(nullable = false)
  private Long userId;

  /** 계좌 번호 (고유) */
  @Column(nullable = false, length = 50)
  private String accountNo;

  /** SSAFY 발급 사용자 키 */
  @Column(length = 64)
  private String userKey;

}