package com.joeun.daeyeohaeyoung.domain.user.controller;

import com.joeun.daeyeohaeyoung.domain.user.api.AuthApi;
import com.joeun.daeyeohaeyoung.domain.user.web.AuthCode;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequiredArgsConstructor
@Validated
@RequestMapping("/api/v1/auth")
public class AuthController implements AuthApi {

    @PostMapping("/login/oauth2/code/kakao")
    public ApiResponse<Map<String, String>> oauthLoginExample() {
        HttpHeaders headers = new HttpHeaders();
        headers.add(HttpHeaders.SET_COOKIE, "refreshToken=abc.def.ghi; HttpOnly; Path=/; Max-Age=604800;");
        return ApiResponse.ok(AuthCode.LOGIN_USER, Map.of("accessToken", "eyJhb..."));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout() {
        HttpHeaders headers = new HttpHeaders();
        headers.add(HttpHeaders.SET_COOKIE, "refreshToken=; HttpOnly; Path=/; Max-Age=0;");
        return ApiResponse.ok(AuthCode.LOGOUT_USER);
    }

    @PostMapping("/refresh")
    public ApiResponse<Map<String, String>> refreshToken() {
        HttpHeaders headers = new HttpHeaders();
        headers.add(HttpHeaders.SET_COOKIE, "refreshToken=new.abc.def; HttpOnly; Path=/; Max-Age=604800;");
        return ApiResponse.ok(AuthCode.REFRESH_TOKEN, Map.of("accessToken", "eyJhb..."));
    }

    @PostMapping("/password/reset")
    public ApiResponse<Void> resetPassword() {
        return ApiResponse.ok(AuthCode.RESET_PASSWORD);
    }
}
