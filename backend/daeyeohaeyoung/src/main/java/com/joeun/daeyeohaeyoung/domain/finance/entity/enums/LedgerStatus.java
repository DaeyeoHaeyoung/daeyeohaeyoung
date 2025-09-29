package com.joeun.daeyeohaeyoung.domain.finance.entity.enums;

public enum LedgerStatus {
  POSTED,     // 집행/반영 완료
  PENDING,    // 집행 대기 (잡/스케줄러)
  FAILED      // 집행 실패 (보상/재시도)
}