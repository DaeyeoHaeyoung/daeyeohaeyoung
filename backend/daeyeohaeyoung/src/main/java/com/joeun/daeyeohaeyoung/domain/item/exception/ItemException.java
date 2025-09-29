package com.joeun.daeyeohaeyoung.domain.item.exception;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;
import lombok.Getter;
import org.springframework.http.HttpStatus;
@Getter
public class ItemException  extends RuntimeException{
    private final StatusCode code;
    private final HttpStatus status;

    public ItemException(StatusCode code, HttpStatus status) {
        super(code.getMessage());
        this.code = code;
        this.status = status;
    }
}

