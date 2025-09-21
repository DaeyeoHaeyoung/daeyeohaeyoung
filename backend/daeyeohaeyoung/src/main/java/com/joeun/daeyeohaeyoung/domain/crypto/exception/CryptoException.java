package com.joeun.daeyeohaeyoung.domain.crypto.exception;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;
import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class CryptoException extends RuntimeException {

    private final StatusCode statusCode;
    private final HttpStatus httpStatus;

    public CryptoException(StatusCode statusCode, HttpStatus httpStatus) {
        super(statusCode.getMessage());
        this.statusCode = statusCode;
        this.httpStatus = httpStatus;
    }

    public CryptoException(StatusCode statusCode, HttpStatus httpStatus, Throwable cause) {
        super(statusCode.getMessage(), cause);
        this.statusCode = statusCode;
        this.httpStatus = httpStatus;
    }
}