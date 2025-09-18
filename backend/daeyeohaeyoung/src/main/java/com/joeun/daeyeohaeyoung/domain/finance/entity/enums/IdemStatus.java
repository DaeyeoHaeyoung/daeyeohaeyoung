package com.joeun.daeyeohaeyoung.domain.finance.entity.enums;

public enum IdemStatus {
  IN_PROGRESS,  // 선점/처리 중
  SUCCEEDED,    // 처리 성공 (responseBody 보유)
  FAILED        // 처리 실패 (정책에 따라 재시도/보상)
}