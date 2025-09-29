package com.joeun.daeyeohaeyoung.domain.qr.exception;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;
import lombok.Getter;
import org.springframework.http.HttpStatus;
@Getter
public class QrException  extends RuntimeException{
  private final StatusCode code;
  private final HttpStatus status;

  public QrException(StatusCode code, HttpStatus status) {
    super(code.getMessage());
    this.code = code;
    this.status = status;
  }
}