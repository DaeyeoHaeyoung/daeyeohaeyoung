package com.joeun.daeyeohaeyoung.global.web;

import com.joeun.daeyeohaeyoung.domain.item.exception.ItemException;
import com.joeun.daeyeohaeyoung.domain.qr.exception.QrException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;


@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(ItemException.class)
    public ApiResponse<Void> handleItemException(ItemException ex) {
        return ApiResponse.error(ex.getCode(), ex.getStatus());
    }

    @ExceptionHandler(QrException.class)
    public ApiResponse<Void> handleItemException(QrException ex) {
        return ApiResponse.error(ex.getCode(), ex.getStatus());
    }
}
