package com.joeun.daeyeohaeyoung.domain.file.exception;

import com.joeun.daeyeohaeyoung.global.web.StatusCode;
import org.springframework.http.HttpStatus;

public class FileException extends RuntimeException {
    private final StatusCode statusCode;

    public FileException(StatusCode statusCode) {
        super(statusCode != null ? statusCode.getMessage() : null);
        this.statusCode = statusCode;
    }

    public FileException(StatusCode statusCode, String detail) {
        super(detail != null ? detail : (statusCode != null ? statusCode.getMessage() : null));
        this.statusCode = statusCode;
    }

    public FileException(StatusCode statusCode, Throwable cause) {
        super(statusCode != null ? statusCode.getMessage() : null, cause);
        this.statusCode = statusCode;
    }

    public FileException(StatusCode statusCode, String detail, Throwable cause) {
        super(detail != null ? detail : (statusCode != null ? statusCode.getMessage() : null), cause);
        this.statusCode = statusCode;
    }

    public StatusCode getStatusCode() {
        return statusCode;
    }
}
