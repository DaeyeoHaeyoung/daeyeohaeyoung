package com.joeun.daeyeohaeyoung.domain.finance.entity.enums;

public enum EscrowTxnType {
  HOLD,       // 예치(보관)
  LATE,       // 연체 발생/누적
  RELEASE,    // 소유자 정산 송금
  REFUND      // 대여자 환불
}