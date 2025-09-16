package com.joeun.daeyeohaeyoung.domain.user.controller;

import com.joeun.daeyeohaeyoung.domain.user.api.UserApi;
import com.joeun.daeyeohaeyoung.domain.user.dto.request.UserProfileCreateRequest;
import com.joeun.daeyeohaeyoung.domain.user.dto.request.UserProfileEditRequest;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.UserResponse;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.ValidEmailResponse;
import com.joeun.daeyeohaeyoung.domain.user.entity.UserRole;
import com.joeun.daeyeohaeyoung.domain.user.service.UserService;
import com.joeun.daeyeohaeyoung.domain.user.web.UserCode;
import com.joeun.daeyeohaeyoung.domain.user.web.UserErrCode;
import com.joeun.daeyeohaeyoung.global.util.CookieUtils;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import com.joeun.daeyeohaeyoung.infra.jwt.JwtProvider;
import com.joeun.daeyeohaeyoung.infra.jwt.JwtToken;
import io.jsonwebtoken.Claims;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@Validated
@RequestMapping("/api/v1/users")
public class UserController implements UserApi {

    private final UserService userService;
    private final JwtProvider jwtProvider;

    @PostMapping("/signup")
    public ApiResponse<Void> signUp(@RequestBody @Valid UserProfileCreateRequest request
    , @RequestHeader("temp_token") String tempToken) {
        if(tempToken == null || tempToken.isEmpty()) {
            return ApiResponse.error(UserErrCode.TEMP_TOKEN_MISSING, HttpStatus.BAD_REQUEST);
        }
        Claims claims = jwtProvider.getClaims(tempToken);
        String sub = claims.getSubject();
        Long userId = userService.registerUser(request, sub);
        JwtToken tokens = jwtProvider.provideTokens(String.valueOf(userId), UserRole.USER);
        HttpHeaders headers = new HttpHeaders();
        headers.add("Set-Cookie", CookieUtils.createAccessTokenCookie(tokens.accessToken()).toString());
        headers.add("Set-Cookie", CookieUtils.createRefreshTokenCookie(tokens.refreshToken()).toString());

        return ApiResponse.ok(UserCode.CREATE_USER, headers);
    }

    @GetMapping("/me")
    public ApiResponse<UserResponse> getCurrentUser() {
        return ApiResponse.ok(UserCode.GET_USER,
                UserResponse.builder()
                        .id(1L)
                        .name("방승철")
                        .email("example@example.com")
                        .profileImage("https://example.com/profile.jpg")
                        .role("USER")
                        .build());
    }

    @PatchMapping
    public ApiResponse<Void> updateCurrentUser(@RequestBody @Valid UserProfileEditRequest request) {
        return ApiResponse.ok(UserCode.UPDATE_PROFILE);
    }

    @DeleteMapping
    public ApiResponse<Void> deleteCurrentUser() {
        return ApiResponse.ok(UserCode.DELETE_USER);
    }

    @GetMapping("/check-email")
    public ApiResponse<ValidEmailResponse> checkEmailExists(@RequestParam @Valid String email) {
        return ApiResponse.ok(UserCode.CHECK_EMAIL, ValidEmailResponse.builder().result(true).build());
    }

    @PostMapping("/verify-email")
    public ApiResponse<Void> sendEmailVerification(@RequestParam @Valid String email) {
        return ApiResponse.ok(UserCode.EMAIL_SENT);
    }

    @PostMapping("/verify-code")
    public ApiResponse<Void> verifyEmailCode(@RequestParam @Valid String email, @RequestParam @Valid String code) {
        return ApiResponse.ok(UserCode.VALIDATE_CODE);
    }

}
