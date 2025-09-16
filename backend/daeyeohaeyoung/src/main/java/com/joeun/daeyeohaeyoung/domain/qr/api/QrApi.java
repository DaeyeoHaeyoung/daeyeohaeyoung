package com.joeun.daeyeohaeyoung.domain.qr.api;

import com.joeun.daeyeohaeyoung.domain.qr.dto.PickupQrIssueRequest;
import com.joeun.daeyeohaeyoung.domain.qr.dto.QrIssueResponse;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "QR API", description = "대여용 QR 발급 API")
public interface QrApi {

    @Operation(
            summary = "픽업 QR 발급 (판매자)",
            description = """
            아이템 대여를 위한 QR을 발급합니다. <br>
            응답의 <code>qrUrl</code> 문자열을 프론트에서 QR 이미지로 렌더링하면 됩니다.
            """
    )
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "200", description = "발급 성공",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(name = "성공 예시", value = """
                {
                  "code": "RENTAL-QR-001",
                  "message": "픽업 QR이 발급되었습니다.",
                  "data": {
                    "qrId": 123,
                    "jti": "550e8400-e29b-41d4-a716-446655440000",
                    "qrUrl": "daeyo://qr?token=aT1OCMkRK6s...mWTtoIrJ",
                    "expiresAt": "2025-09-12T05:30:00"
                  }
                }
                """)
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "404", description = "아이템 없음",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                { "code": "ITEM-ERR-001", "message": "아이템을 찾을 수 없습니다." }
                """)
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "409", description = "대여 불가 상태",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                { "code": "ITEM-ERR-004", "message": "현재 상태에서 허용되지 않는 요청입니다." }
                """)
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "403", description = "권한 없음",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                { "code": "RENTAL-ERR-009", "message": "권한이 없습니다." }
                """)
                    )
            )
    })
    ApiResponse<QrIssueResponse> issuePickupQr(
            @Parameter(description = "픽업 QR 발급 요청 바디") PickupQrIssueRequest request,
            @Parameter(hidden = true) CustomUserDetails userDetails
    );
}
