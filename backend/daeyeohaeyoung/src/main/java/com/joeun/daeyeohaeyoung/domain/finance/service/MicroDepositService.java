package com.joeun.daeyeohaeyoung.domain.finance.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.AccountAuthEnvelope;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.CheckAuthcodeResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.MicroDepositRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.MicroDepositResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.OpenAccountAuthResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.VerifyMicroDepositRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.VerifyMicroDepositResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.UserKeyLookupRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.UserKeyLookUp.UserKeyLookupResponse;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.HeaderFactory;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.SsafyAccountAuthClient;
import com.joeun.daeyeohaeyoung.domain.finance.service.Resolver.DbAccountResolver;
import feign.FeignException;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.apache.coyote.BadRequestException;
import org.springframework.data.crossstore.ChangeSetPersister.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MicroDepositService {

  private final SsafyAccountAuthClient accountAuthClient;
  private final HeaderFactory headerFactory;
  private final UserKeyLookupService userKeyLookupService;

  /** 1원 송금 시작: 외부 openAccountAuth 호출만 수행(PENDING 반환) */
  @Transactional
  public MicroDepositResponse create(MicroDepositRequest req,  String actor) {
    String companyName = "대여해영";

    UserKeyLookupRequest uklRequest = new UserKeyLookupRequest(req.getEmail());
    UserKeyLookupResponse uklResponse = userKeyLookupService.lookup(uklRequest);

    ApiHeader h = headerFactory.openAccountAuthHeader(uklResponse.getUserKey());
    AccountAuthEnvelope payload = AccountAuthEnvelope.builder()
        .header(h)
        .accountNo(req.getAccountNo())
        .authText(companyName)
        .build();

    OpenAccountAuthResponse resp = null;
    String externalTxId = null;
    String errorMessage = null;
    String status = "FAILED"; // 기본은 실패

    try {
      resp = accountAuthClient.openAccountAuth(payload);

      if (resp != null && resp.isSuccess()) {
        status = "PENDING"; // 송금 성공 → 코드 검증 대기
        externalTxId = resp.getTransactionUniqueNo();
      } else if (resp != null && resp.getHeader() != null) {
        errorMessage = resp.getHeader().getResponseMessage();
      }

    } catch (feign.FeignException ex) {
      try {
        String body = ex.contentUTF8();
        ObjectMapper om = new ObjectMapper();
        JsonNode node = om.readTree(body);
        errorMessage = node.path("responseMessage").asText(null);
      } catch (Exception ignore) {
        errorMessage = "Unknown error";
      }
    } catch (RuntimeException ex) {
      errorMessage = ex.getMessage();
    }

    return new MicroDepositResponse(
        new MicroDepositResponse.DataBody(
            status,
            mask(req.getAccountNo()),
            companyName,
            externalTxId,
            errorMessage
        )
    );
  }

  /** 1원 검증: 외부 checkAuthCode 호출 결과만으로 판정(VERIFIED/FAILED) */
  @Transactional(readOnly = true)
  public VerifyMicroDepositResponse verify(VerifyMicroDepositRequest req) {

    UserKeyLookupRequest uklRequest = new UserKeyLookupRequest(req.getEmail());
    UserKeyLookupResponse uklResponse = userKeyLookupService.lookup(uklRequest);

    // 1) SSAFY checkAuthCode 호출 (authText 고정)
    ApiHeader header = headerFactory.checkAuthCodeHeader(uklResponse.getUserKey());
    AccountAuthEnvelope payload = AccountAuthEnvelope.builder()
        .header(header)
        .accountNo(req.getAccountNo())
        .authText("대여해영")
        .authCode(req.getAuthCode())
        .build();

    CheckAuthcodeResponse resp = null;
    boolean ok = false;
    String externalTxId = null;
    String errorMessage = null;

    try {
      resp = accountAuthClient.checkAuthCode(payload);

      ok = resp != null
          && resp.getHeader() != null
          && "H0000".equals(resp.getHeader().getResponseCode())
          && resp.getRec() != null
          && "SUCCESS".equalsIgnoreCase(resp.getRec().getStatus())
          && req.getAccountNo().equals(resp.getRec().getAccountNo());

      if (resp != null && resp.getRec() != null) {
        externalTxId = resp.getRec().getTransactionUniqueNo();
      }

    } catch (feign.FeignException ex) {

      try {
        String body = ex.contentUTF8();
        ObjectMapper om = new ObjectMapper();
        JsonNode node = om.readTree(body);

        errorMessage = node.path("responseMessage").asText(null); // "인증코드가 유효하지 않습니다."
      } catch (Exception ignore) {
        errorMessage = "Unknown error";
      }
      ok = false;

    } catch (RuntimeException ex) {
      // 기타 런타임 예외
      errorMessage = ex.getMessage();
      ok = false;

    }

    return new VerifyMicroDepositResponse(
        new VerifyMicroDepositResponse.DataBody(
            mask(req.getAccountNo()),           // 예: 001****51239
            ok ? "VERIFIED" : "FAILED",
            externalTxId,
            ok ? Instant.now() : null,                  // VERIFIED 아니면 null
            errorMessage
        )
    );
  }

  private String mask(String accountNo) {
    if (accountNo == null || accountNo.length() < 6) return "****";
    int n = accountNo.length();
    return accountNo.substring(0, 3) + "****" + accountNo.substring(Math.max(0, n - 5));
  }

}