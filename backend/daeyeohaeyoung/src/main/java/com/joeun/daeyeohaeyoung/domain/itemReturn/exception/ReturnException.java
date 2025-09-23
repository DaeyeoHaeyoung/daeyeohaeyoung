package com.joeun.daeyeohaeyoung.domain.itemReturn.exception;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;
import lombok.Getter;

@Getter
public class ReturnException extends RuntimeException {
    private final StatusCode statusCode;

    public ReturnException(StatusCode statusCode) {
        super(statusCode.getMessage());
        this.statusCode = statusCode;
    }
    public ReturnException(StatusCode statusCode, Throwable cause) {
        super(statusCode.getMessage(), cause);
        this.statusCode = statusCode;
    }
}