package com.joeun.daeyeohaeyoung.domain.finance.service;

import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.AccountBalanceDto;
import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.InquireBalanceRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.InquireBalanceResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.InquireHistoryRequest;
import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.InquireHistoryResponse;
import com.joeun.daeyeohaeyoung.domain.finance.dto.FinAccount.TransactionListDto;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.ApiHeader;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.HeaderFactory;
import com.joeun.daeyeohaeyoung.domain.finance.openFeign.SsafyDemandDepositClient;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class FinAccountService {

  private final SsafyDemandDepositClient client;
  private final HeaderFactory headerFactory;

  /** 잔액 조회 */
  public AccountBalanceDto inquireBalance(String userKey, String accountNo) {
    ApiHeader header = headerFactory.inquireBalanceHeader(userKey);

    InquireBalanceRequest req = InquireBalanceRequest.builder()
        .Header(header)
        .accountNo(accountNo)
        .build();

    InquireBalanceResponse res = client.inquireBalance(req);
    ensureOk(res.getHeader() != null ? res.getHeader().getResponseCode() : null,
        res.getHeader() != null ? res.getHeader().getResponseMessage() : null,
        "balance");

    String currency = (res.getRec() != null && res.getRec().getCurrency() != null)
        ? res.getRec().getCurrency() : "KRW";

    BigDecimal balance = new BigDecimal(
        res.getRec() != null && res.getRec().getAccountBalance() != null
            ? res.getRec().getAccountBalance() : "0"
    );

    return AccountBalanceDto.builder()
        .currency(currency)
        .balance(balance)
        .build();
  }

  public TransactionListDto inquireHistory(
      String userKey,
      String accountNo,
      String startDate,
      String endDate,
      String transactionType,
      String orderByType,
      boolean asDateTime
  ) {
    ApiHeader header = headerFactory.inquireHistoryHeader(userKey);

    InquireHistoryRequest req = InquireHistoryRequest.builder()
        .Header(header)
        .accountNo(accountNo)
        .startDate(startDate)
        .endDate(endDate)
        .transactionType(transactionType)
        .orderByType(orderByType)
        .build();

    InquireHistoryResponse res = client.inquireHistory(req);
    ensureOk(res.getHeader() == null ? null : res.getHeader().getResponseCode(),
        res.getHeader() == null ? null : res.getHeader().getResponseMessage(),
        "history");

    DateTimeFormatter dtf = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    return TransactionListDto.builder()
        .list(res.getRec().getList().stream().map(tx -> {
          TransactionListDto.Item.ItemBuilder b = TransactionListDto.Item.builder()
              .transactionType(tx.getTransactionType())
              .transactionTypeName(tx.getTransactionTypeName())
              .transactionBalance(tx.getTransactionBalance())
              .transactionAfterBalance(tx.getTransactionAfterBalance())
              .transactionSummary(tx.getTransactionSummary());

          if (asDateTime) {
            String dt = (tx.getTransactionDate() == null ? "" : tx.getTransactionDate())
                + (tx.getTransactionTime() == null ? "000000" : tx.getTransactionTime());
            b.transactionDateTime(LocalDateTime.parse(dt, dtf));
          } else {
            b.transactionDate(tx.getTransactionDate());
            b.transactionTime(tx.getTransactionTime());
          }
          return b.build();
        }).collect(Collectors.toList()))
        .build();
  }

  private void ensureOk(String code, String message, String tag) {
    if (!"H0000".equals(code)) {
      throw new IllegalStateException(
          String.format("SSAFY %s API error: %s - %s", tag, code, message)
      );
    }
  }

}
