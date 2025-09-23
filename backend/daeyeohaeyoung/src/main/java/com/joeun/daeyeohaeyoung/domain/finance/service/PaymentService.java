package com.joeun.daeyeohaeyoung.domain.finance.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Hold.CreateHoldRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Hold.CreateHoldResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.LateFee.LateFeeBatchResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.LateFee.LateFeeItemResult;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Release.ReleaseBatchResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Release.ReleaseItemResult;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Transfer.TransferRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.Transfer.TransferResponse;
import com.joeun.daeyeohaeyoung.domain.finance.entity.ActiveRentalView;
import com.joeun.daeyeohaeyoung.domain.finance.entity.EscrowLedger;
import com.joeun.daeyeohaeyoung.domain.finance.entity.UserBankAccount;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.EscrowPurpose;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.EscrowTxnType;
import com.joeun.daeyeohaeyoung.domain.finance.entity.enums.LedgerStatus;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.HeaderFactory;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.SsafyDemandDepositClient;
import com.joeun.daeyeohaeyoung.domain.finance.repository.ActiveRentalViewRepository;
import com.joeun.daeyeohaeyoung.domain.finance.repository.EscrowLedgerRepository;
import com.joeun.daeyeohaeyoung.domain.finance.repository.UserBankAccountRepository;
import com.joeun.daeyeohaeyoung.domain.finance.service.Resolver.AccountResolver;
import com.joeun.daeyeohaeyoung.domain.finance.service.Resolver.UserKeyResolver;
import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import com.joeun.daeyeohaeyoung.domain.rental.entity.RentalStatus;
import com.joeun.daeyeohaeyoung.domain.rental.repository.RentalRepository;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserReliabilityRepository;
import feign.FeignException;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.TimeZone;
import lombok.RequiredArgsConstructor;
import org.apache.hc.client5.http.HttpResponseException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PaymentService {

  private final SsafyDemandDepositClient ssafyClient;
  private final HeaderFactory headerFactory;

  private final EscrowLedgerRepository escrowLedgerRepository;
  private final ActiveRentalViewRepository activeRentalViewRepository;
  private final RentalRepository rentalRepository;
  private final UserBankAccountRepository userBankAccountRepository;
  private final UserReliabilityRepository userReliabilityRepository;

  // yml 직접 주입
  @Value("${ssafy.institution-code}")
  private String institutionCode;
  @Value("${ssafy.fintech-app-no}")
  private String fintechAppNo;
  @Value("${ssafy.api-key}")
  private String apiKey;
  @Value("${ssafy.escrow.account-no}")
  private String escrowAccountNo;
  @Value("${ssafy.userkey.micro-deposit-fixed}")
  private String systemUserKey;

  private final AccountResolver accountResolver;   // 출금계좌 번호 조회용
  private final UserKeyResolver userKeyResolver;   // SSAFY userKey 조회용

  public CreateHoldResponse createHold(CreateHoldRequest req) {
    // 1) 검증
    if (req.getRentalId() == null || req.getPayerUserId() == null ||
        req.getAmount() == null || req.getAmount() <= 0) {
      throw new IllegalArgumentException("invalid request");
    }
    if (escrowLedgerRepository.existsByRentalIdAndTxnType(req.getRentalId(), EscrowTxnType.HOLD)) {
      throw new IllegalArgumentException("invalid request");
    }

    final Long payerUserId = req.getPayerUserId();
    final Long sellerUserId = rentalRepository.findOwnerUserIdByRentalId(req.getRentalId());

    if (sellerUserId == null) {
      throw new IllegalArgumentException("owner not found for rentalId=" + req.getRentalId());
    }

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

        ZoneId KST = ZoneId.of("Asia/Seoul");

        // 3-1) 신뢰도 조회 (없으면 기본 36.5로 처리)
        BigDecimal temp = userReliabilityRepository.findByUser_Id(sellerUserId)
            .map(r -> r.getReliabilityTemp())   // 타입이 명확해짐
            .orElse(new BigDecimal("36.5"));

        // 3-2) temp → 1~7일 매핑
        int releaseDelayDays = computeReleaseDelayDays(temp);

        // 3-3) 예정일 산출
        LocalDateTime scheduledReleaseAt = LocalDateTime.now(KST).plusDays(releaseDelayDays);

        EscrowLedger ledger = escrowLedgerRepository.save(
            EscrowLedger.builder()
                .rentalId(req.getRentalId())
                .purpose(EscrowPurpose.RENT)
                .txnType(EscrowTxnType.HOLD)
                .status(LedgerStatus.POSTED)
                .amountWon(req.getAmount())
                .scheduledReleaseAt(scheduledReleaseAt)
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

        String msg = "Unknown error";
        if (sResp != null) {
          if (sResp.getHeader() != null) {
            String code = sResp.getHeader().getResponseCode();
            String m = sResp.getHeader().getResponseMessage();
            if (m != null && !m.isBlank()) {
              msg = (code != null && !code.isBlank()) ? code + " " + m : m;
            } else if (code != null && !code.isBlank()) {
              msg = code;
            }
          }
        }

        EscrowLedger failed = escrowLedgerRepository.save(
            EscrowLedger.builder()
                .rentalId(req.getRentalId())
                .purpose(EscrowPurpose.RENT)
                .txnType(EscrowTxnType.HOLD)
                .status(LedgerStatus.FAILED)
                .amountWon(req.getAmount())
                .scheduledReleaseAt(null)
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
        msg = node.path("responseCode").asText("") + " " +
            node.path("responseMessage").asText("Unknown error");
      } catch (Exception ignore) {
      }

      EscrowLedger failed = escrowLedgerRepository.save(
          EscrowLedger.builder()
              .rentalId(req.getRentalId())
              .purpose(EscrowPurpose.RENT)
              .txnType(EscrowTxnType.HOLD)
              .status(LedgerStatus.FAILED)
              .amountWon(req.getAmount())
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
              null, null, null,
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

  public ReleaseBatchResponse releaseAllDue() {
    LocalDateTime now = LocalDateTime.now();

    List<ActiveRentalView> targets = activeRentalViewRepository.findDueForRelease(now);

    List<ReleaseItemResult> results = new ArrayList<>();
    for (ActiveRentalView v : targets) {
      results.add(processOneRelease(v, now));
    }
    return new ReleaseBatchResponse(now, results);
  }

  @Transactional(propagation = Propagation.REQUIRES_NEW)
  protected ReleaseItemResult processOneRelease(ActiveRentalView v, LocalDateTime cutoff) {
    final Long rentalId = v.getRentalId();

    // 0) 잔액/스케줄 재검증
    final Long posted = escrowLedgerRepository.calcPostedBalance(rentalId).orElse(0L);
    if (posted <= 0) {
      return new ReleaseItemResult(rentalId, v.getNextReleaseAt(), 0L, null, "SKIPPED", null,
          "잔액 없음");
    }
    if (v.getNextReleaseAt() == null || v.getNextReleaseAt().isAfter(cutoff)) {
      return new ReleaseItemResult(rentalId, v.getNextReleaseAt(), posted, null, "SKIPPED", null,
          "예정일 미도래");
    }

    // 1) 소유자 계좌 조회
    Rental rental = rentalRepository.findById(rentalId).orElse(null);
    if (rental == null) {
      return new ReleaseItemResult(rentalId, v.getNextReleaseAt(), posted, null, "ERROR", null,
          "rental 없음");
    }
    String ownerAccountNo = userBankAccountRepository.findByUserId(rental.getRenterId())
        .map(UserBankAccount::getAccountNo).orElse(null);
    if (ownerAccountNo == null || ownerAccountNo.isBlank()) {
      return new ReleaseItemResult(rentalId, v.getNextReleaseAt(), posted, null, "ERROR", null,
          "소유자 계좌 없음");
    }

    // 2) 멱등(간단)
    if (escrowLedgerRepository.existsByRentalIdAndTxnTypeAndStatus(
        rentalId, EscrowTxnType.RELEASE, LedgerStatus.POSTED)) {
      return new ReleaseItemResult(rentalId, v.getNextReleaseAt(), posted, ownerAccountNo,
          "SKIPPED", null, "이미 정산됨");
    }

    // 3) SSAFY 송금 (HOLD DTO 재사용, 방향 반전)
    String summary = "[Daeyo]RELEASE rental:" + rentalId;
    ApiHeader header = headerFactory.transferHeader(
        (systemUserKey != null && !systemUserKey.isBlank()) ? systemUserKey : null);

    TransferRequest sReq = TransferRequest.builder()
        .Header(header)
        .withdrawalAccountNo(escrowAccountNo)   // 출금: 에스크로
        .withdrawalTransactionSummary(summary)
        .depositAccountNo(ownerAccountNo)       // 입금: 소유자
        .depositTransactionSummary(summary)
        .transactionBalance(posted)
        .build();

    try {
      // === 호출 & 성공여부 판정 (HTTP 200이지만 실패코드인 경우도 여기서 처리) ===
      TransferResponse sResp = ssafyClient.transfer(sReq);
      String code =
          (sResp != null && sResp.getHeader() != null) ? sResp.getHeader().getResponseCode() : null;
      String msg =
          (sResp != null && sResp.getHeader() != null) ? sResp.getHeader().getResponseMessage()
              : null;

      if ("H0000".equals(code)) {
        // 성공 → POSTED
        escrowLedgerRepository.save(EscrowLedger.builder()
            .rentalId(rentalId)
            .purpose(EscrowPurpose.RENT)
            .txnType(EscrowTxnType.RELEASE)
            .status(LedgerStatus.POSTED)
            .amountWon(posted)
            .scheduledReleaseAt(v.getNextReleaseAt())
            .build());
        return new ReleaseItemResult(rentalId, v.getNextReleaseAt(), posted, ownerAccountNo, "OK",
            code, msg);
      } else {
        // 실패코드 → FAILED
        String reason = ((code != null && !code.isBlank()) ? code + " " : "") + (msg != null ? msg
            : "Unknown error");
        escrowLedgerRepository.save(EscrowLedger.builder()
            .rentalId(rentalId)
            .purpose(EscrowPurpose.RENT)
            .txnType(EscrowTxnType.RELEASE)
            .status(LedgerStatus.FAILED)
            .amountWon(posted)
            .scheduledReleaseAt(v.getNextReleaseAt())
            .failureReason(reason)
            .build());
        return new ReleaseItemResult(rentalId, v.getNextReleaseAt(), posted, ownerAccountNo,
            "ERROR", code, msg);
      }

    } catch (FeignException ex) {
      // === HTTP/네트워크 오류 등 ===
      String code = null, msg = null;
      try {
        // 표준 에러(JSON)에서 responseCode/responseMessage만 “간단히” 추출
        String body = ex.contentUTF8();
        ObjectMapper om = new ObjectMapper();
        JsonNode root = om.readTree(body);
        // 케이스 1) {"responseCode":"A1014","responseMessage":"..."}
        code = safeText(root.get("responseCode"));
        msg = safeText(root.get("responseMessage"));
        // 케이스 2) {"Header":{"responseCode":"A1014","responseMessage":"..."}}
        if ((code == null || msg == null) && root.has("Header")) {
          JsonNode h = root.get("Header");
          if (code == null)
            code = safeText(h.get("responseCode"));
          if (msg == null)
            msg = safeText(h.get("responseMessage"));
        }
      } catch (Exception ignore) {
        // 바디 파싱 실패 시 code/msg는 null로 둔다
      }

      String reason = (code != null ? code + " " : "") + (msg != null ? msg
          : ("HTTP " + ex.status() + " " + ex.getMessage()));
      escrowLedgerRepository.save(EscrowLedger.builder()
          .rentalId(rentalId)
          .purpose(EscrowPurpose.RENT)
          .txnType(EscrowTxnType.RELEASE)
          .status(LedgerStatus.FAILED)
          .amountWon(posted)
          .scheduledReleaseAt(v.getNextReleaseAt())
          .failureReason(reason)
          .build());

      return new ReleaseItemResult(rentalId, v.getNextReleaseAt(), posted, ownerAccountNo,
          "ERROR", (code != null ? code : String.valueOf(ex.status())),
          (msg != null ? msg : ex.getMessage()));
    }
  }

  // JSON 값 안전 추출(빈 문자열 → null)
  private String safeText(JsonNode n) {
    if (n == null || n.isNull() || n.isMissingNode())
      return null;
    String t = n.asText();
    return (t == null || t.isBlank()) ? null : t;
  }

  @Transactional
  public LateFeeBatchResponse chargeAllOverdueLateFees() {
    LocalDate today = LocalDate.now();
    LocalDateTime startOfToday = today.atStartOfDay();

    List<Rental> targets = rentalRepository.findOverdueRentalsByDay(startOfToday);
    List<LateFeeItemResult> results = new ArrayList<>();
    int processed = 0, posted = 0, failed = 0, skipped = 0;

    for (Rental r : targets) {
      var res = chargeOneLateFee(r.getId(), today);

      if ("SKIPPED".equals(res.status())) {
        skipped++;
        continue;
      }
      processed++;
      results.add(res);
      if ("POSTED".equals(res.status()))
        posted++;
      else if ("FAILED".equals(res.status()))
        failed++;
    }

    return new LateFeeBatchResponse(LocalDateTime.now(), processed, posted, failed, skipped,
        results);
  }

  /**
   * 단건 처리: ALWAYS 호출 → SSAFY 이체 + 원장 업데이트
   */
  @Transactional(propagation = Propagation.REQUIRES_NEW)
  public LateFeeItemResult chargeOneLateFee(Long rentalId, LocalDate today) {
    Rental rental = rentalRepository.findById(rentalId)
        .orElse(null);
    if (rental == null)
      return LateFeeItemResult.skipped(rentalId, "RENTAL_NOT_FOUND");
    if (rental.getStatus() != RentalStatus.ACTIVE || rental.getDueAt() == null) {
      return LateFeeItemResult.skipped(rentalId, "NOT_ACTIVE_OR_NO_DUE_AT");
    }
    if (rental.getLateFeeAmt() == null || rental.getLateFeeAmt() <= 0) {
      return LateFeeItemResult.skipped(rentalId, "NO_LATE_FEE_AMT");
    }

    long overdueDays = Math.max(0,
        Duration.between(rental.getDueAt().toLocalDate().atStartOfDay(), today.atStartOfDay())
            .toDays());
    if (overdueDays <= 0) {
      return LateFeeItemResult.skipped(rentalId, "NOT_OVERDUE");
    }

    long postedLate = escrowLedgerRepository.sumPostedLateAmount(rentalId, EscrowTxnType.LATE,
        LedgerStatus.POSTED); // LATE+POSTED 합계(원)
    long alreadyDays = postedLate / rental.getLateFeeAmt();
    long newlyDays = overdueDays - alreadyDays;
    if (newlyDays <= 0) {
      return LateFeeItemResult.skipped(rentalId, "NO_NEW_DAYS");
    }

    long amount = rental.getLateFeeAmt() * newlyDays;

    // 출금(렌터) → 입금(셀러) 계좌 조회
    String withdrawalAccountNo = userBankAccountRepository.findByUserId(rental.getRenterId())
        .map(UserBankAccount::getAccountNo).orElse(null);
    if (withdrawalAccountNo == null || withdrawalAccountNo.isBlank()) {
      return LateFeeItemResult.skipped(rentalId, "RENTER_ACCOUNT_MISSING");
    }
    String depositAccountNo = userBankAccountRepository.findByUserId(rental.getSellerId())
        .map(UserBankAccount::getAccountNo).orElse(null);
    if (depositAccountNo == null || depositAccountNo.isBlank()) {
      return LateFeeItemResult.skipped(rentalId, "SELLER_ACCOUNT_MISSING");
    }

    // Header.userKey 선택 (RENTER | SELLER | SYSTEM)
    String renterKey = userKeyResolver.resolve(rental.getRenterId());
    ApiHeader header = headerFactory.transferHeader(renterKey);

    // 원장 PENDING 생성
    EscrowLedger ledger = escrowLedgerRepository.save(EscrowLedger.builder()
        .rentalId(rentalId)
        .purpose(EscrowPurpose.LATE_FEE)
        .txnType(EscrowTxnType.LATE)
        .status(LedgerStatus.PENDING)
        .amountWon(amount)
        .build());

    // 이체 호출
    String summary = "[Daeyo]LATE rental:" + rentalId + " +" + newlyDays + "d";
    TransferRequest req = TransferRequest.builder()
        .Header(header)
        .withdrawalAccountNo(withdrawalAccountNo)
        .withdrawalTransactionSummary(summary)
        .depositAccountNo(depositAccountNo)
        .depositTransactionSummary(summary)
        .transactionBalance(amount)
        .build();

    try {
      TransferResponse resp = ssafyClient.transfer(req);
      String code =
          (resp != null && resp.getHeader() != null) ? resp.getHeader().getResponseCode() : null;
      String msg =
          (resp != null && resp.getHeader() != null) ? resp.getHeader().getResponseMessage() : null;

      if ("H0000".equals(code)) {
        ledger.setStatus(LedgerStatus.POSTED);
        ledger.setFailureReason(null);
        return LateFeeItemResult.posted(
            rentalId, overdueDays, alreadyDays, newlyDays, amount,
            ledger.getId(), code, msg
        );
      } else {
        String reason = ((code != null && !code.isBlank()) ? code + " " : "")
            + (msg != null ? msg : "Unknown error");
        ledger.setStatus(LedgerStatus.FAILED);
        ledger.setFailureReason(reason);
        return LateFeeItemResult.failed(
            rentalId, overdueDays, alreadyDays, newlyDays, amount,
            ledger.getId(), code, msg
        );
      }

    } catch (FeignException ex) {
      // ===== 정산 로직과 동일한 방식으로 오류 바디에서 code/message 추출 =====
      String code = null, msg = null;
      try {
        String body = ex.contentUTF8();               // 표준 에러 JSON 바디
        ObjectMapper om = new ObjectMapper();
        JsonNode root = om.readTree(body);

        // 케이스 1) {"responseCode":"A1014","responseMessage":"..."}
        code = safeText(root.get("responseCode"));
        msg = safeText(root.get("responseMessage"));

        // 케이스 2) {"Header":{"responseCode":"A1014","responseMessage":"..."}}
        if ((code == null || msg == null) && root.has("Header")) {
          JsonNode h = root.get("Header");
          if (code == null)
            code = safeText(h.get("responseCode"));
          if (msg == null)
            msg = safeText(h.get("responseMessage"));
        }
      } catch (Exception ignore) {
        // 바디 파싱 실패 시 code/msg는 null 유지
      }

      String reason = (code != null ? code + " " : "")
          + (msg != null ? msg : ("HTTP " + ex.status() + " " + ex.getMessage()));
      ledger.setStatus(LedgerStatus.FAILED);
      ledger.setFailureReason(reason);

      return LateFeeItemResult.failed(
          rentalId, overdueDays, alreadyDays, newlyDays, amount,
          ledger.getId(),
          (code != null ? code : String.valueOf(ex.status())),
          (msg != null ? msg : ex.getMessage())
      );

    } catch (Exception ex) {
      // 기타 예외는 일반 예외 메시지로 정리
      ledger.setStatus(LedgerStatus.FAILED);
      ledger.setFailureReason(
          "EXCEPTION " + ex.getClass().getSimpleName() + ": " + ex.getMessage());

      return LateFeeItemResult.failed(
          rentalId, overdueDays, alreadyDays, newlyDays, amount,
          ledger.getId(), "EXCEPTION", ex.getMessage()
      );
    }
  }

  private static int computeReleaseDelayDays(BigDecimal reliabilityTemp) {
    if (reliabilityTemp == null) reliabilityTemp = new BigDecimal("36.5"); // 디폴트
    // 1) 입력 클램프
    BigDecimal min = new BigDecimal("33.0");
    BigDecimal max = new BigDecimal("42.0");
    if (reliabilityTemp.compareTo(min) < 0) reliabilityTemp = min;
    if (reliabilityTemp.compareTo(max) > 0) reliabilityTemp = max;

    // 2) 선형 매핑: 33.0~42.0 -> 7~1 (소수점 반올림)
    double t = reliabilityTemp.doubleValue();
    int days = (int) Math.round(7 - ((t - 33.0) / 9.0) * 6.0);

    // 3) 출력 클램프 1~7
    if (days < 1) days = 1;
    if (days > 7) days = 7;
    return days;
  }
}