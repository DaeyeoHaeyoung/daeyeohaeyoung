package com.joeun.daeyeohaeyoung.domain.finance.service;

import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.AccountAuthEnvelope;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.CheckAuthcodeResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.MicroDepositRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.MicroDepositResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.OpenAccountAuthResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.VerifyMicroDepositRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.MicroDeposit.VerifyMicroDepositResponse;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.HeaderFactory;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.SsafyAccountAuthClient;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MicroDepositService {

  private final SsafyAccountAuthClient accountAuthClient;
  private final HeaderFactory headerFactory;

  /** 1원 송금 시작: 외부 openAccountAuth 호출만 수행(PENDING 반환) */
  @Transactional
  public MicroDepositResponse create(MicroDepositRequest req, String idempotencyKey, String actor) {
    String companyName = (req.getCompanyName()==null || req.getCompanyName().isBlank()) ? "SSAFY" : req.getCompanyName();

    ApiHeader h = headerFactory.openAccountAuthHeader();
    AccountAuthEnvelope payload = AccountAuthEnvelope.builder()
        .header(h)
        .accountNo(req.getAccountNo())
        .authText(companyName)
        .build();

    OpenAccountAuthResponse resp = accountAuthClient.openAccountAuth(payload);
    if (!resp.isSuccess()) {
      throw new IllegalStateException("1원 송금 실패: " + (resp.getHeader()!=null ? resp.getHeader().getResponseMessage() : "UNKNOWN"));
    }

    return new MicroDepositResponse(
        new MicroDepositResponse.DataBody(
            "PENDING",
            mask(req.getAccountNo()),
            companyName,
            resp.getTransactionUniqueNo()
        )
    );
  }

  /** 1원 검증: 외부 checkAuthCode 호출 결과만으로 판정(VERIFIED/FAILED) */
  @Transactional(readOnly = true)
  public VerifyMicroDepositResponse verify(VerifyMicroDepositRequest req, String idempotencyKey) {
    ApiHeader header = headerFactory.checkAuthCodeHeader();
    AccountAuthEnvelope payload = AccountAuthEnvelope.builder()
        .header(header)
        .accountNo(req.getAuthCode())
        .authCode(req.getAuthCode())
        .build();

    CheckAuthcodeResponse resp = accountAuthClient.checkAuthCode(payload);
    boolean ok = resp.isSuccess();

    return new VerifyMicroDepositResponse(
        new VerifyMicroDepositResponse.DataBody(
            ok ? "VERIFIED" : "FAILED",
            mask(req.getAuthCode())
        )
    );
  }

  private String mask(String accountNo) {
    if (accountNo == null || accountNo.length() < 6) return "****";
    int n = accountNo.length();
    return accountNo.substring(0, 3) + "****" + accountNo.substring(Math.max(0, n - 5));
  }
}