package com.equitylens.exception;

import org.springframework.http.HttpStatus;

public class AlphaVantageException extends RuntimeException {

    private final HttpStatus status;

    public AlphaVantageException(String message, HttpStatus status) {
        super(message);
        this.status = status;
    }

    public AlphaVantageException(String message) {
        this(message, HttpStatus.BAD_GATEWAY);
    }

    public HttpStatus getStatus() {
        return status;
    }
}
