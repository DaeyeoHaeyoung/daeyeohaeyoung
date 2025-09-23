package com.joeun.daeyeohaeyoung.domain.finance.openFeign;

import java.util.concurrent.ThreadLocalRandom;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

/** 금융망 호출용 헤더 생성기 (1원 송금/검증 전용 고정 userKey 사용) */
@Component
public class HeaderFactory {

  @Value("${ssafy.institution-code}") private String institutionCode;
  @Value("${ssafy.fintech-app-no}")   private String fintechAppNo;
  @Value("${ssafy.api-key}")          private String adminApiKey;

  // 1원 송금/검증 공용 운영자 userKey
  @Value("${ssafy.userkey.micro-deposit-fixed:}")
  private String microDepositFixedUserKey;

  public ApiHeader openAccountAuthHeader() {
    ApiHeader h = base("openAccountAuth", "openAccountAuth");
    h.setUserKey(microDepositFixedUserKey); // ✅ userKey 별도 필드에 세팅
    return h;
  }

  public ApiHeader checkAuthCodeHeader() {
    ApiHeader h = base("checkAuthCode", "checkAuthCode");
    h.setUserKey(microDepositFixedUserKey);
    return h;
  }

  public ApiHeader transferHeader(String userKey) {
    ApiHeader h = base("updateDemandDepositAccountTransfer",
        "updateDemandDepositAccountTransfer");
    h.setUserKey(userKey);
    return h;
  }

  public ApiHeader memberSearchHeader() {
    // SSAFY 문서 기준: 회원 조회는 별도의 userKey가 필요 없음
    ApiHeader h = base("memberSearch", "memberSearch");
    // userKey는 세팅하지 않음
    return h;
  }

  /** 잔액 조회 전용 헤더 */
  public ApiHeader inquireBalanceHeader(String userKey) {
    ApiHeader h = base("inquireDemandDepositAccountBalance", "inquireDemandDepositAccountBalance");
    h.setUserKey(userKey);
    return h;
  }

  /** 거래내역 조회 전용 헤더 */
  public ApiHeader inquireHistoryHeader(String userKey) {
    ApiHeader h = base("inquireTransactionHistoryList", "inquireTransactionHistoryList");
    h.setUserKey(userKey);
    return h;
  }

  private ApiHeader base(String apiName, String serviceCode) {
    ZonedDateTime now = ZonedDateTime.now(ZoneId.of("Asia/Seoul"));
    ApiHeader h = new ApiHeader();
    h.setApiName(apiName);
    h.setTransmissionDate(DateTimeFormatter.ofPattern("yyyyMMdd").format(now));
    h.setTransmissionTime(DateTimeFormatter.ofPattern("HHmmss").format(now));
    h.setInstitutionCode(institutionCode);
    h.setFintechAppNo(fintechAppNo);
    h.setApiServiceCode(serviceCode);
    h.setInstitutionTransactionUniqueNo(institutionTxnNo20()); // 20자리 숫자
    h.setApiKey(adminApiKey); // ✅ 기관키는 apiKey에 유지
    return h;
  }

  /** 금융망 요구사항: 숫자 20자리(yyyyMMddHHmmss + 6자리 난수) */
  private String institutionTxnNo20() {
    String ts = DateTimeFormatter.ofPattern("yyyyMMddHHmmss")
        .format(ZonedDateTime.now(ZoneId.of("Asia/Seoul")));
    String rand6 = String.format("%06d", ThreadLocalRandom.current().nextInt(0, 1_000_000));
    return ts + rand6;
  }

  private String microDepositOperatorUserKey() {
    if (microDepositFixedUserKey == null || microDepositFixedUserKey.isBlank()) {
      throw new IllegalStateException("ssafy.userkey.micro-deposit-fixed 미설정");
    }
    return microDepositFixedUserKey;
  }

  private String idemKey(String api) {
    String ts = java.time.format.DateTimeFormatter.ofPattern("yyyyMMddHHmmss")
        .format(java.time.ZonedDateTime.now(java.time.ZoneId.of("Asia/Seoul")));
    String rand = String.valueOf((long)(Math.random()*1_000_000L) + 100_000L).substring(0,6);
    return ts + rand;
  }
}
