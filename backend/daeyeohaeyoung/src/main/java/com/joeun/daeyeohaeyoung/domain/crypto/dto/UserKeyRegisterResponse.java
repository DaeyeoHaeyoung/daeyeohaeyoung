package com.joeun.daeyeohaeyoung.domain.crypto.dto;

import org.w3c.dom.Text;

public record UserKeyRegisterResponse(
        String kid,
        String  fingerprintSha256,
        String status
) {}