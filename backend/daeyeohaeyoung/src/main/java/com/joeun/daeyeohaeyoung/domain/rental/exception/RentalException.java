package com.joeun.daeyeohaeyoung.domain.rental.exception;

import com.joeun.daeyeohaeyoung.domain.rental.web.RentalErrCode;
import com.joeun.daeyeohaeyoung.global.web.StatusCode;
import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class RentalException  extends RuntimeException{
    private final StatusCode code;
    private final HttpStatus status;

    public RentalException(StatusCode code, HttpStatus status) {
        super(code.getMessage());
        this.code = code;
        this.status = status;
    }
    public RentalException(RentalErrCode code) {
        this(code, HttpStatus.BAD_REQUEST);
    }
}
