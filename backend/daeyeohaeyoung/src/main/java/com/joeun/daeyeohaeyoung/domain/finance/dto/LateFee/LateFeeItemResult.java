package com.joeun.daeyeohaeyoung.domain.finance.dto.LateFee;

public record LateFeeItemResult(
    Long rentalId,
    Long overdueDays,
    Long alreadyChargedDays,
    Long newlyChargedDays,
    Long amountWon,
    Long ledgerId,
    String status,          // POSTED | FAILED | SKIPPED
    String code,            // SSAFY 응답코드 or EXCEPTION
    String message          // SSAFY 메시지 or 예외 메시지/사유
) {
  public static LateFeeItemResult skipped(Long id, String reason) {
    return new LateFeeItemResult(id, null, null, null, null, null, "SKIPPED", null, reason);
  }
  public static LateFeeItemResult posted(Long id, long o, long a, long n, long amt,
      Long ledgerId, String code, String msg) {
    return new LateFeeItemResult(id, o, a, n, amt, ledgerId, "POSTED", code, msg);
  }
  public static LateFeeItemResult failed(Long id, long o, long a, long n, long amt,
      Long ledgerId, String code, String msg) {
    return new LateFeeItemResult(id, o, a, n, amt, ledgerId, "FAILED", code, msg);
  }
}