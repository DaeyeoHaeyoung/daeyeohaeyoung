package com.joeun.daeyeohaeyoung.domain.finance.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Hold.CreateHoldRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Hold.CreateHoldResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Transfer.TransferRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Transfer.TransferResponse;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.HeaderFactory;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.SsafyDemandDepositClient;
import feign.FeignException;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class PaymentService {

  private final SsafyDemandDepositClient ssafyClient;
  private final HeaderFactory headerFactory;

  // yml 직접 주입
  @Value("${ssafy.institution-code}")   private String institutionCode;
  @Value("${ssafy.fintech-app-no}")     private String fintechAppNo;
  @Value("${ssafy.api-key}")            private String apiKey;
  @Value("${ssafy.escrow.account-no}")  private String escrowAccountNo;

  // --- mock resolver 대체: 간단 매핑 ---
  private String resolveWithdrawalAccountNo(Long payerUserId) {
    // 실제에선 DB 조회; 지금은 mock
    return "0018494690545870";
  }
  private String resolveUserKey(Long payerUserId) {
    // 실제에선 사용자별 SSAFY userKey; 지금은 고정 키 사용
    return "62ac7f9a-e3d9-498f-9509-193c9f5ad89c";
  }

  public CreateHoldResponse createHold(CreateHoldRequest req) {
    // 1) 검증
    if (req.getRentalId() == null || req.getPayerUserId() == null ||
        req.getAmount() == null || req.getAmount() <= 0) {
      throw new IllegalArgumentException("invalid request");
    }

    // 2) mock 매핑
    String withdrawalAccountNo = resolveWithdrawalAccountNo(req.getPayerUserId());
    String userKey = resolveUserKey(req.getPayerUserId());

    // 3) SSAFY Header
    ApiHeader header = headerFactory.transferHeader(userKey);

    String summary = String.format("[Daeyo]RENTAL_FEE rental:%d", req.getRentalId());

    // 4) SSAFY 요청
    TransferRequest sReq = TransferRequest.builder()
        .Header(header)
        .depositAccountNo(escrowAccountNo)              // 입금: 중앙 에스크로
        .depositTransactionSummary(summary)
        .transactionBalance(req.getAmount())            // 금액
        .withdrawalAccountNo(withdrawalAccountNo)       // 출금: 대여자
        .withdrawalTransactionSummary(summary)
        .build();

    try {
      TransferResponse sResp = ssafyClient.transfer(sReq);

      if (sResp != null && sResp.getHeader() != null
          && "H0000".equals(sResp.getHeader().getResponseCode())) {

        String nowIso = Instant.now().toString();
        long fakeHoldLedgerId = System.currentTimeMillis();

        return CreateHoldResponse.builder()
            .data(new CreateHoldResponse.DataBody(
                fakeHoldLedgerId,
                req.getRentalId(),
                req.getPayerUserId(),
                "RENTAL_FEE",
                req.getAmount(),
                "POSTED",
                sResp.getHeader().getInstitutionTransactionUniqueNo(),
                nowIso,
                nowIso,
                null                           // errorMessage 없음
            ))
            .build();
      } else {
        String msg = sResp != null && sResp.getHeader() != null
            ? sResp.getHeader().getResponseMessage()
            : "Unknown error";

        return CreateHoldResponse.builder()
            .data(new CreateHoldResponse.DataBody(
                null,
                req.getRentalId(),
                req.getPayerUserId(),
                "RENTAL_FEE",
                req.getAmount(),
                "FAILED",
                null,
                null,
                null,
                msg
            ))
            .build();
      }

    } catch (FeignException ex) {
      String msg = "Unknown error";
      try {
        String body = ex.contentUTF8();
        ObjectMapper om = new ObjectMapper();
        JsonNode node = om.readTree(body);

        if (node.has("Header")) {
          msg = node.path("Header").path("responseMessage").asText("Unknown error");
        } else if (node.has("message")) {
          msg = node.path("message").asText("Unknown error");
        }
      } catch (Exception ignore) { }

      return CreateHoldResponse.builder()
          .data(new CreateHoldResponse.DataBody(
              null,
              req.getRentalId(),
              req.getPayerUserId(),
              "RENTAL_FEE",
              req.getAmount(),
              "FAILED",
              null,
              null,
              null,
              msg
          ))
          .build();

    } catch (RuntimeException ex) {
      return CreateHoldResponse.builder()
          .data(new CreateHoldResponse.DataBody(
              null,
              req.getRentalId(),
              req.getPayerUserId(),
              "RENTAL_FEE",
              req.getAmount(),
              "FAILED",
              null,
              null,
              null,
              ex.getMessage()
          ))
          .build();
    }
  }

}