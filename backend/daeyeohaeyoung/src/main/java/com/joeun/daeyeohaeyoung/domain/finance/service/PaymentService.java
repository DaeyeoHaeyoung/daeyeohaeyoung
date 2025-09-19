package com.joeun.daeyeohaeyoung.domain.finance.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Hold.CreateHoldRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Hold.CreateHoldResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Transfer.TransferRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Transfer.TransferResponse;
import com.joeun.daeyeohaeyoung.domain.finance.entity.EscrowLedger;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.EscrowPurpose;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.EscrowTxnType;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.LedgerStatus;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.HeaderFactory;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.SsafyDemandDepositClient;
import com.joeun.daeyeohaeyoung.domain.finance.repository.EscrowLedgerRepository;
import com.joeun.daeyeohaeyoung.domain.finance.service.Resolver.AccountResolver;
import com.joeun.daeyeohaeyoung.domain.finance.service.Resolver.UserKeyResolver;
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

  private final EscrowLedgerRepository escrowLedgerRepository;

  // yml 직접 주입
  @Value("${ssafy.institution-code}")   private String institutionCode;
  @Value("${ssafy.fintech-app-no}")     private String fintechAppNo;
  @Value("${ssafy.api-key}")            private String apiKey;
  @Value("${ssafy.escrow.account-no}")  private String escrowAccountNo;

  private final AccountResolver accountResolver;   // 출금계좌 번호 조회용
  private final UserKeyResolver userKeyResolver;   // SSAFY userKey 조회용

  public CreateHoldResponse createHold(CreateHoldRequest req) {
    // 1) 검증
    if (req.getRentalId() == null || req.getPayerUserId() == null ||
        req.getAmount() == null || req.getAmount() <= 0) {
      throw new IllegalArgumentException("invalid request");
    }

    final Long payerUserId = req.getPayerUserId();

    // 2) mock 매핑
    String withdrawalAccountNo = accountResolver.resolveWithdrawalAccountNo(payerUserId);
    String userKey = userKeyResolver.resolve(payerUserId);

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

        EscrowLedger ledger = escrowLedgerRepository.save(
            EscrowLedger.builder()
                .rentalId(req.getRentalId())
                .purpose(EscrowPurpose.RENT)
                .txnType(EscrowTxnType.HOLD)
                .status(LedgerStatus.POSTED)
                .amountWon(req.getAmount())
                .scheduledReleaseAt(null)
                .releasedAt(null)
                .failureReason(null)
                .build()
        );

        String nowIso = Instant.now().toString();

        return CreateHoldResponse.builder()
            .data(new CreateHoldResponse.DataBody(
                ledger.getId(),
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

        EscrowLedger failed = escrowLedgerRepository.save(
            EscrowLedger.builder()
                .rentalId(req.getRentalId())
                .purpose(EscrowPurpose.RENT)
                .txnType(EscrowTxnType.HOLD)
                .status(LedgerStatus.FAILED)
                .amountWon(req.getAmount())
                .scheduledReleaseAt(null)
                .releasedAt(null)
                .failureReason(msg)
                .build()
        );

        return CreateHoldResponse.builder()
            .data(new CreateHoldResponse.DataBody(
                failed.getId(),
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

      EscrowLedger failed = escrowLedgerRepository.save(
          EscrowLedger.builder()
              .rentalId(req.getRentalId())
              .purpose(EscrowPurpose.RENT)
              .txnType(EscrowTxnType.HOLD)
              .status(LedgerStatus.FAILED)
              .amountWon(req.getAmount())
              .scheduledReleaseAt(null)
              .releasedAt(null)
              .failureReason(msg)
              .build()
      );

      return CreateHoldResponse.builder()
          .data(new CreateHoldResponse.DataBody(
              failed.getId(),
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

      EscrowLedger failed = escrowLedgerRepository.save(
          EscrowLedger.builder()
              .rentalId(req.getRentalId())
              .purpose(EscrowPurpose.RENT)
              .txnType(EscrowTxnType.HOLD)
              .status(LedgerStatus.FAILED)
              .amountWon(req.getAmount())
              .scheduledReleaseAt(null)
              .releasedAt(null)
              .failureReason(ex.getMessage())
              .build()
      );

      return CreateHoldResponse.builder()
          .data(new CreateHoldResponse.DataBody(
              failed.getId(),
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