package com.joeun.daeyeohaeyoung.domain.auth.controller;

import com.joeun.daeyeohaeyoung.domain.auth.api.AuthApi;
import com.joeun.daeyeohaeyoung.domain.auth.dto.AccessTokenResponse;
import com.joeun.daeyeohaeyoung.domain.auth.dto.VerifyMailResponse;
import com.joeun.daeyeohaeyoung.domain.auth.service.AuthService;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.ValidEmailResponse;
import com.joeun.daeyeohaeyoung.domain.auth.service.MailService;
import com.joeun.daeyeohaeyoung.domain.user.service.UserService;
import com.joeun.daeyeohaeyoung.domain.user.web.UserCode;
import com.joeun.daeyeohaeyoung.global.util.CookieUtils;
import com.joeun.daeyeohaeyoung.domain.auth.web.AuthCode;
import com.joeun.daeyeohaeyoung.domain.auth.web.AuthErrCode;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.WebUtils;

import java.util.Map;

@RestController
@RequiredArgsConstructor
@Validated
@RequestMapping("/api/v1/auth")
public class AuthController implements AuthApi {

    private final AuthService authService;
    private final UserService userService;
    private final MailService mailService;

    @PostMapping("/login/oauth2/code/kakao")
    public ApiResponse<Map<String, String>> oauthLoginExample() {
        HttpHeaders headers = new HttpHeaders();
        headers.add(HttpHeaders.SET_COOKIE, "refreshToken=abc.def.ghi; HttpOnly; Path=/; Max-Age=604800;");
        return ApiResponse.ok(AuthCode.LOGIN_USER, Map.of("accessToken", "eyJhb..."));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(HttpServletRequest request, @CookieValue(value = "refresh_token", required = false) String refreshToken,
                                    @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        String accessToken = request.getHeader(HttpHeaders.AUTHORIZATION);

        if (accessToken == null || refreshToken == null) {
            return ApiResponse.error(AuthErrCode.UNAUTHORIZED_ACCESS, HttpStatus.UNAUTHORIZED);
        }

        authService.logoutUser(accessToken, refreshToken);
        HttpHeaders headers = new HttpHeaders();
        headers.add("Set-Cookie", CookieUtils.clearAccessTokenCookie().toString());
        headers.add("Set-Cookie", CookieUtils.clearRefreshTokenCookie().toString());

        return ApiResponse.ok(AuthCode.LOGOUT_USER, headers);
    }

    @PostMapping("/refresh")
    public ApiResponse<AccessTokenResponse> refreshToken(HttpServletRequest request,
                                                         HttpServletResponse response
    ) {
        Cookie cookie = WebUtils.getCookie(request, "refresh_token");
        if (cookie == null) {
            return ApiResponse.error(AuthErrCode.UNAUTHORIZED_ACCESS, HttpStatus.BAD_REQUEST);
        }

        String refreshToken = cookie.getValue();

        return ApiResponse.ok(AuthCode.REFRESH_TOKEN, authService.refreshAccessToken(refreshToken));
    }

    @PostMapping("/password/reset")
    public ApiResponse<Void> resetPassword() {
        return ApiResponse.ok(AuthCode.RESET_PASSWORD);
    }

    @GetMapping("/check-email")
    public ApiResponse<ValidEmailResponse> checkEmailExists(@RequestParam @Valid String email) {
        ValidEmailResponse response = userService.isEmailTaken(email);
        if(response.result()){
            return ApiResponse.ok(AuthCode.CHECK_EMAIL, response);
        } else {
            return ApiResponse.ok(AuthCode.CHECK_INVALID_EMAIL, response);
        }
    }

    @PostMapping("/verify-email")
    public ApiResponse<Void> sendEmailVerification(@RequestParam @Valid String email) {
        mailService.sendMail(email);
        return ApiResponse.ok(AuthCode.EMAIL_SENT);
    }

    @PostMapping("/verify-code")
    public ApiResponse<Void> verifyEmailCode(@RequestParam @Valid String email, @RequestParam @Valid String code) {
        VerifyMailResponse verifyMailResponse = mailService.verifyMail(email, code);
        if (verifyMailResponse.isVerified()){
            return ApiResponse.ok(AuthCode.VALIDATE_CODE);
        } else {
            return ApiResponse.ok(AuthCode.INVALID_CODE);
        }
    }
}
