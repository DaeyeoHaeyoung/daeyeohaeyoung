package com.joeun.daeyeohaeyoung.domain.user.api;

import com.joeun.daeyeohaeyoung.domain.user.dto.request.UserProfileCreateRequest;
import com.joeun.daeyeohaeyoung.domain.user.dto.request.UserProfileEditRequest;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.UserResponse;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.ValidEmailResponse;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import com.joeun.daeyeohaeyoung.global.web.wrappers.user.UserResponseWrapper;
import com.joeun.daeyeohaeyoung.global.web.wrappers.user.ValidEmailResponseWrapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;

@Tag(name = "유저 API", description = "유저 관련 API")
public interface UserApi {

    @Operation(summary = "회원 가입", description = "새로운 유저를 등록합니다.")
    public ApiResponse<Void> signUp(@RequestBody @Valid UserProfileCreateRequest request
            , @RequestHeader("temp_token") String tempToken);

    @Operation(summary = "현재 유저 정보 조회", description = "현재 인증된 유저의 정보를 조회합니다.")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "성공",
            content = @Content(schema = @Schema(implementation = UserResponseWrapper.class))
    )
    public ApiResponse<UserResponse> getCurrentUser();

    @Operation(summary = "현재 유저 정보 수정", description = "현재 인증된 유저의 프로필 정보를 수정합니다.")
    public ApiResponse<Void> updateCurrentUser(@RequestBody @Valid UserProfileEditRequest request);

    @Operation(summary = "현재 유저 탈퇴", description = "현재 인증된 유저의 계정을 삭제합니다.")
    public ApiResponse<Void> deleteCurrentUser();

    @Operation(summary = "이메일 중복 확인", description = "주어진 이메일이 이미 등록되어 있는지 확인합니다.")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "성공",
            content = @Content(schema = @Schema(implementation = ValidEmailResponseWrapper.class))
    )
    public ApiResponse<ValidEmailResponse> checkEmailExists(@RequestParam @Valid String email);

    @Operation(summary = "이메일 인증 코드 발송", description = "주어진 이메일로 인증 코드를 발송합니다.")
    public ApiResponse<Void> sendEmailVerification(@RequestParam @Valid String email);

    @Operation(summary = "이메일 인증 코드 검증", description = "주어진 이메일과 인증 코드가 일치하는지 검증합니다.")
    public ApiResponse<Void> verifyEmailCode(@RequestParam @Valid String email, @RequestParam @Valid String code);
}
