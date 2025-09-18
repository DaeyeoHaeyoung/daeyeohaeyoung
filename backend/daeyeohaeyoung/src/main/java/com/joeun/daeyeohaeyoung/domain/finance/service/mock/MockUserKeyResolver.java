package com.joeun.daeyeohaeyoung.domain.finance.service.mock;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import org.springframework.stereotype.Component;

// 현재는 mock 데이터로 구성, user 연동 시 DB 연동하도록 수정 필요함
@Component
public class MockUserKeyResolver implements UserKeyResolver {

  @Override
  public String resolve(Long userId) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      byte[] dig = md.digest(("mock-user-" + userId).getBytes(StandardCharsets.UTF_8));
      // SSAFY userKey가 UUID 형태라면 아래처럼 36자 형식으로 가짜 생성
      String hex = HexFormat.of().formatHex(dig);
      // 8-4-4-4-12 형태로 자르기
      return String.format("%s-%s-%s-%s-%s",
          hex.substring(0, 8),
          hex.substring(8, 12),
          hex.substring(12, 16),
          hex.substring(16, 20),
          hex.substring(20, 32));
    } catch (Exception e) {
      // 혹시 모를 예외 대비 고정 프리셋
      return "00000000-0000-0000-0000-000000000000";
    }
  }
}