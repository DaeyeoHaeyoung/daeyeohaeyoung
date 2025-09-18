package com.joeun.daeyeohaeyoung.domain.user.controller;

import com.joeun.daeyeohaeyoung.domain.user.api.UserApi;
import com.joeun.daeyeohaeyoung.domain.user.dto.request.UserProfileCreateRequest;
import com.joeun.daeyeohaeyoung.domain.user.dto.request.UserProfileEditRequest;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.UserResponse;
import com.joeun.daeyeohaeyoung.domain.user.entity.UserRole;
import com.joeun.daeyeohaeyoung.domain.user.service.UserService;
import com.joeun.daeyeohaeyoung.domain.user.web.UserCode;
import com.joeun.daeyeohaeyoung.domain.user.web.UserErrCode;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.util.CookieUtils;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import com.joeun.daeyeohaeyoung.infra.jwt.JwtProvider;
import com.joeun.daeyeohaeyoung.infra.jwt.JwtToken;
import io.jsonwebtoken.Claims;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
    , @CookieValue(value = "temp_token", required = false) String tempToken) {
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
    public ApiResponse<UserResponse> getUser(@AuthenticationPrincipal CustomUserDetails userDetails) {
        UserResponse profile = userService.getUserProfile(userDetails.getId());
        return ApiResponse.ok(UserCode.GET_USER, profile);
    }

    @PatchMapping
    public ApiResponse<Void> updateUser(@RequestBody @Valid UserProfileEditRequest request,
                                               @AuthenticationPrincipal CustomUserDetails userDetails) {
        userService.updateUserProfile(userDetails.getId(), request);
        return ApiResponse.ok(UserCode.UPDATE_PROFILE);
    }

    @DeleteMapping
    public ApiResponse<Void> deleteUser(@AuthenticationPrincipal CustomUserDetails userDetails) {
        userService.deleteUser(userDetails.getId());
        return ApiResponse.ok(UserCode.DELETE_USER);
    }
}
