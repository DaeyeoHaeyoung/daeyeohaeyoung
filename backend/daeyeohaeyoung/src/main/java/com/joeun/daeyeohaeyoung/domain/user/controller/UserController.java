package com.joeun.daeyeohaeyoung.domain.user.controller;

import com.joeun.daeyeohaeyoung.domain.user.api.UserApi;
import com.joeun.daeyeohaeyoung.domain.user.dto.request.UserProfileCreateRequest;
import com.joeun.daeyeohaeyoung.domain.user.dto.request.UserProfileEditRequest;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.ReliabilityTempResponse;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.UserResponse;
import com.joeun.daeyeohaeyoung.domain.user.entity.UserRole;
import com.joeun.daeyeohaeyoung.domain.user.service.UserReliabilityService;
import com.joeun.daeyeohaeyoung.domain.user.service.UserService;
import com.joeun.daeyeohaeyoung.domain.user.web.UserCode;
import com.joeun.daeyeohaeyoung.domain.user.web.UserErrCode;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import com.joeun.daeyeohaeyoung.infra.jwt.JwtProvider;
import com.joeun.daeyeohaeyoung.infra.jwt.JwtToken;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
    private final UserReliabilityService userReliabilityService;

    @PostMapping("/signup")
    public ApiResponse<JwtToken> signUp(@RequestBody @Valid UserProfileCreateRequest request
    , @RequestHeader(name = "temp_token") String tempToken) {
        Claims claims = jwtProvider.getClaims(tempToken);
        String sub = claims.getSubject();
        Long userId = userService.registerUser(request, sub);
        JwtToken tokens = jwtProvider.provideTokens(String.valueOf(userId), UserRole.USER);

        return ApiResponse.ok(UserCode.CREATE_USER, tokens);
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

    @GetMapping("/{userId}/reliability")
    public ResponseEntity<ReliabilityTempResponse> getReliabilityTemp(@PathVariable Long userId) {
        BigDecimal temp = userReliabilityService.getReliabilityTemp(userId);
        return ResponseEntity.ok(new ReliabilityTempResponse(userId, temp));
    }
}
