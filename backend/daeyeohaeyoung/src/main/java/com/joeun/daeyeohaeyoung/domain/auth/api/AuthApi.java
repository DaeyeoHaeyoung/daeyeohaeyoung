package com.joeun.daeyeohaeyoung.domain.auth.api;

import com.joeun.daeyeohaeyoung.domain.auth.dto.AccessTokenResponse;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.ValidEmailResponse;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import com.joeun.daeyeohaeyoung.global.web.wrappers.user.ValidEmailResponseWrapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.Map;

@Tag(name = "인증 API", description = "인증 관련 API")
public interface AuthApi {

    @Operation(
            summary = "OAuth 로그인 처리",
            description = """
        이 API는 동작하지 않습니다. Swagger 작성을 위해 만들어진 예시 메서드입니다. <br>
        OAuth 로그인 후 accessToken과 refreshToken을 발급합니다. <br>
        OAuth 인증 후 accessToken은 JSON body로, refreshToken은 HttpOnly 쿠키로 내려갑니다. <br>
        Swagger에서는 refreshToken을 확인할 수 없지만, 실제 응답에는 Set-Cookie 헤더로 내려갑니다. <br>
        set-cookie: refreshToken=abc.def.ghi; HttpOnly; Path=/; Max-Age=604800;
        """)
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "로그인 성공", content = @Content(
                    mediaType = "application/json",
                    examples = @ExampleObject(name = "accessToken 예시", value =
                            """
                                {
                                    "code": "SUCCESS",
                                    "message": "성공적으로 처리되었습니다.",
                                    "data": {
                                            "accessToken": "eyJhb..."
                                            }
                                }
                            """)
            )),
    })
    public ApiResponse<Map<String, String>> oauthLoginExample();

    @Operation(summary = "로그아웃", description = "로그아웃 처리 후 refreshToken 쿠키를 삭제합니다.")
    public ApiResponse<Void> logout(HttpServletRequest request, @CookieValue(value = "refresh_token", required = false) String refreshToken,
                                    @AuthenticationPrincipal CustomUserDetails userDetails,
                                    HttpServletResponse response
    );

    @Operation(
            summary = "토큰 재발급",
            description = """
        이 API는 동작하지 않습니다. Swagger 작성을 위해 만들어진 예시 메서드입니다. <br>
        만료된 accessToken을 재발급합니다. <br>
        새로운 accessToken은 JSON body로, 새로운 refreshToken은 HttpOnly 쿠키로 내려갑니다. <br>
        Swagger에서는 refreshToken을 확인할 수 없지만, 실제 응답에는 Set-Cookie 헤더로 내려갑니다. <br>
        set-cookie: refreshToken=new.abc.def; HttpOnly; Path=/; Max-Age=604800;
        """)
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "로그인 성공", content = @Content(
                    mediaType = "application/json",
                    examples = @ExampleObject(name = "accessToken 예시", value =
                            """
                                {
                                    "code": "SUCCESS",
                                    "message": "성공적으로 처리되었습니다.",
                                    "data": {
                                            "accessToken": "eyJhb..."
                                            }
                                }
                            """)
            )),
    })
    public ApiResponse<AccessTokenResponse> refreshToken(HttpServletRequest request,
                                                         HttpServletResponse response
    );

    @Operation(summary = "비밀번호 재설정", description = "비밀번호 재설정 요청을 처리합니다.")
    public ApiResponse<Void> resetPassword();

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
