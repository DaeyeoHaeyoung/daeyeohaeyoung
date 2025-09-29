package com.joeun.daeyeohaeyoung.domain.itemReturn.api;

import com.joeun.daeyeohaeyoung.domain.itemReturn.dto.ReturnConfirmResponse;
import com.joeun.daeyeohaeyoung.domain.itemReturn.dto.ReturnQrConfirmRequest;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "반납 API", description = "반납 QR 스캔/확정 API")
public interface ReturnApi {

    @Operation(
            summary = "반납 QR 스캔 처리",
            description = """
            반납용 QR을 스캔해 전달된 opaque 토큰을 검증하고 반납을 확정합니다.<br>
            • 토큰 유효성/만료/중복 사용 검사<br>
            • 대여 상태(Active) 및 권한(판매자/대여자) 확인<br>
            • 반납 생성, 연체료 계산, 토큰 1회성 소모
            """
    )
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "200", description = "반납 확정 성공",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(name = "성공 예시", value = """
                    {
                      "code": "RETURN-2001",
                      "message": "반납이 확정되었습니다.",
                      "data": {
                        "returnId": 101,
                        "rentalId": 42,
                        "itemId": 10,
                        "returnQrId": 777,
                        "returnedAt": "2025-09-23T13:20:00",
                        "lateFeeTotal": 3000
                      }
                    }
                    """)
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "404", description = "QR/대여 없음",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                    { "code": "RENTAL-ERR-QR1", "message": "유효하지 않은 QR 토큰입니다." }
                    """)
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "409", description = "상태/권한 오류",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                    { "code": "RENTAL-ERR-RENT2", "message": "현재 상태에서 허용되지 않는 동작입니다." }
                    """)
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "400", description = "잘못된 요청(검증 실패)",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                    { "code": "COMMON-400", "message": "요청 값이 올바르지 않습니다." }
                    """)
                    )
            )
    })
    ApiResponse<ReturnConfirmResponse> confirmReturn(
            @Parameter(description = "반납 QR 스캔 요청 바디(opaque token 원문)")
            ReturnQrConfirmRequest request,
            @Parameter(hidden = true) CustomUserDetails userDetails
    );
}