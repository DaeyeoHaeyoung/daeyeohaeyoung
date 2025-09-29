package com.joeun.daeyeohaeyoung.domain.rental.api;

import com.joeun.daeyeohaeyoung.domain.rental.dto.*;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.parameters.RequestBody;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Tag(name = "대여 API", description = "대여(픽업/전자서명) 관련 API")
public interface RentalApi {

    @Operation(
            summary = "픽업 QR 스캔",
            description = "QR 토큰을 검증하고 PENDING_SIGN 상태의 대여를 생성합니다. 동시에 전자서명 업로드용 Presigned URL을 반환합니다."
    )
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "200", description = "스캔 성공", content = @Content(
                    mediaType = "application/json",
                    examples = @ExampleObject(name = "픽업 스캔 성공 예시", value = """
                            {
                              "code": "RENTAL-001",
                              "message": "대여 QR이 확인되어 PENDING_SIGN가 생성되었습니다.",
                              "data": {
                                "rentalId": 42,
                                "itemId": 10,
                                "sellerId": 7,
                                "renterId": 11,
                                "status": "PENDING_SIGN",
                                "dueAt": "2025-09-18T02:22:00Z",
                                "dailyRentAmount": 15000,
                                "lateFeeAmt": 3000,
                                "damageCompAmount": 400000,
                                "signUploadKey": "uploads/2025/09/16/11/abcdef1234.png",
                                "signUploadUrl": "https://daeyeo-item.s3.us-east-1.amazonaws.com/uploads/2025/09/16/11/abcdef1234.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&..."
                              }
                            }
                            """)
            )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "400", description = "유효하지 않은 토큰/요청",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                                    { "code":"RENTAL-ERR-QR1","message":"유효하지 않은 QR 토큰입니다." }
                                    """)
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "409", description = "이미 사용된 토큰",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                                    { "code":"RENTAL-ERR-QR3","message":"이미 사용된 QR 토큰입니다." }
                                    """)
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "410", description = "만료된 토큰",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                                    { "code":"RENTAL-ERR-QR2","message":"QR 토큰이 만료되었습니다." }
                                    """)
                    )
            )
    })
    ApiResponse<PickupScanResponse> scanPickup(
            @Parameter(description = "픽업 QR 토큰 원문", example = "pONOUHdLBW...NxrAQ8")
            PickupScanRequest req,
            @Parameter(hidden = true) CustomUserDetails userDetails
    );

    @Operation(
            summary = "전자서명 제출(대여 확정)",
            description = "S3에 업로드된 서명 이미지의 key를 제출하면 대여가 ACTIVE로 전환됩니다."
    )
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "200", description = "서명 접수/대여 활성화", content = @Content(
                    mediaType = "application/json",
                    examples = @ExampleObject(name = "전자서명 성공 예시", value = """
                            {
                              "code": "RENTAL-002",
                              "message": "전자서명이 접수되어 대여가 활성화되었습니다.",
                              "data": {
                                "rentalId": 42,
                                "itemId": 10,
                                "sellerId": 7,
                                "renterId": 11,
                                "status": "ACTIVE",
                                "startAt": "2025-09-16T03:00:00",
                                "dueAt": "2025-09-18T00:00:00",
                                "dailyRentAmount": 15000,
                                "totalRentAmount": 30000,
                                "lateFeeAmt": 3000,
                                "damageCompAmount": 400000
                              }
                            }
                            """)
            )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "400", description = "잘못된 상태/요청",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                                    { "code":"RENTAL-ERR-RENT2","message":"현재 상태에서 허용되지 않는 동작입니다." }
                                    """)
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "404", description = "대여 없음",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                                    { "code":"RENTAL-ERR-RENT1","message":"대여를 찾을 수 없습니다." }
                                    """)
                    )
            )
    })
    ApiResponse<RentalResponse> submitSignature(
            @Parameter(description = "대여 ID", example = "42") Long rentalId,
            SignCommitRequest request,
            @Parameter(hidden = true) CustomUserDetails userDetails
    );

    @Operation(
            summary = "판매자 초안 제출",
            description = "판매자가 계약 조건을 작성하고 전자서명을 제출하면 PENDING_SIGN 상태의 렌탈을 생성하고 QR을 발급합니다."
    )
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.
                    ApiResponse(responseCode = "200", description = "초안 생성 성공", content = @Content(
                    mediaType = "application/json",
                    examples = @ExampleObject(value = """
                            {
                              "code": "RENTAL-000",
                              "message": "계약 초안이 생성되었습니다.",
                              "data": {
                                "rentalId": 42,
                                "qrUrl": "https://app.daeyeo.com/q/abc123",
                                "expiresAt": "2025-09-20T03:00:00Z"
                              }
                            }
                            """)
            ))
    })
    ApiResponse<SellerDraftResponse> createDraft(
            @RequestBody SellerDraftRequest request,
            @Parameter(hidden = true) CustomUserDetails userDetails
    );

    @Operation(
            summary = "계약 JSON 조회",
            description = "대여 ID에 해당하는 계약 스냅샷을 정규화(JSON Canonicalization Scheme, RFC8785)된 JSON과 해시값으로 반환합니다. " +
                    "프론트는 이를 해시 → 사용자 개인키로 전자서명해야 합니다."
    )
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.
                    ApiResponse(responseCode = "200", description = "계약 JSON 반환",
                    content = @Content(mediaType = "application/json",
                            examples = @ExampleObject(value = """
                                    {
                                      "code": "RENTAL-003",
                                      "message": "계약 스냅샷이 조회되었습니다.",
                                      "data": {
                                        "canonicalJson": "{\\"dailyRentAmount\\":15000,\\"dueAt\\":\\"2025-09-22T00:00:00Z\\", ...}",
                                        "payloadHashSha256": "e3b0c44298fc1c149afbf4c8996fb924...",
                                        "payload": {
                                          "rentalId": 42,
                                          "itemId": 10,
                                          "sellerId": 7,
                                          "renterId": 11,
                                          "status": "PENDING_SIGN",
                                          "dueAt": "2025-09-22T00:00:00Z",
                                          "dailyRentAmount": 15000,
                                          "lateFeeAmt": 3000,
                                          "damageCompAmount": 400000,
                                          "signImage": {
                                            "bucket": "daeyo-bucket",
                                            "key": "uploads/signatures/2025/09/20/seller-sign.png",
                                            "versionId": "v123",
                                            "checksumSHA256": "abc123...",
                                            "size": 12345,
                                            "contentType": "image/png"
                                          }
                                        }
                                      }
                                    }
                                    """))
            )
    })
    ApiResponse<ContractPayloadResponse> getContractPayload(
            @Parameter(description = "대여 ID", example = "42")
            Long rentalId,
            @Parameter(hidden = true) CustomUserDetails userDetails
    );

    @Operation(
            summary = "[판매자] 판매 이력 목록(집계)",
            description = """
                    판매가능(AVAILABLE)과 판매중(대여 ACTIVE)을 섹션으로 묶어 반환합니다.
                    쿼리 파라미터 section을 넘기면 해당 섹션만 반환합니다.
                    - section=available → data: ItemBriefDto[]
                    - section=active    → data: SellerActiveItemDto[]
                    - section 미지정    → data: SellerInventoryResponse { available[], active[] }
                    """
    )
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "200", description = "조회 성공",
                    content = @Content(mediaType = "application/json",
                            examples = {
                                    @ExampleObject(name = "전체 응답", value = """
                                            {
                                              "code": "RENTAL-LIST-SELLER-200",
                                              "message": "판매자 이력 목록을 불러왔습니다.",
                                              "data": {
                                                "available": [ { "itemId": 101, "title": "맥북 프로 14 대여", "name": "MacBook Pro 14",
                                                  "imageKey": "items/101.png", "dailyRentAmount": 30000, "damageCompAmount": 800000, "lateFeeAmt": 5000 } ],
                                                "active": [ { "itemId": 102, "title": "닌텐도 스위치 대여", "name": "Nintendo Switch OLED",
                                                  "imageKey": "items/102.png", "dailyRentAmount": 10000, "damageCompAmount": 300000, "lateFeeAmt": 3000,
                                                  "startAt": "2025-09-16T03:00:00", "dueAt": "2025-09-18T00:00:00", "renterName": "홍길동" } ]
                                              }
                                            }"""),
                                    @ExampleObject(name = "section=available", value = """
                                            {
                                              "code": "RENTAL-LIST-SELLER-200",
                                              "message": "판매자 이력 목록을 불러왔습니다.",
                                              "data": [
                                                { "itemId": 101, "title": "맥북 프로 14 대여", "name": "MacBook Pro 14",
                                                  "imageKey": "items/101.png", "dailyRentAmount": 30000, "damageCompAmount": 800000, "lateFeeAmt": 5000 }
                                              ]
                                            }"""),
                                    @ExampleObject(name = "section=active", value = """
                                            {
                                              "code": "RENTAL-LIST-SELLER-200",
                                              "message": "판매자 이력 목록을 불러왔습니다.",
                                              "data": [
                                                { "itemId": 102, "title": "닌텐도 스위치 대여", "name": "Nintendo Switch OLED",
                                                  "imageKey": "items/102.png", "dailyRentAmount": 10000, "damageCompAmount": 300000, "lateFeeAmt": 3000,
                                                  "startAt": "2025-09-16T03:00:00", "dueAt": "2025-09-18T00:00:00", "renterName": "홍길동" }
                                              ]
                                            }""")
                            }
                    )
            )
    })
    ApiResponse<?> getSellerInventory(
            @Parameter(hidden = true) @AuthenticationPrincipal CustomUserDetails userDetails,
            @Parameter(description = "반환 섹션 필터 (available | active)", example = "available")
            @RequestParam(value = "section", required = false) String section
    );

    @Operation(
            summary = "[대여자] 대여 이력 목록(집계)",
            description = """
                    대여중(ACTIVE)과 대여끝(RETURNED/CANCELED/EXPIRED)을 섹션으로 묶어 반환합니다.
                    쿼리 파라미터 section을 넘기면 해당 섹션만 반환합니다.
                    - section=ongoing → data: ItemWithRentalDatesDto[]
                    - section=ended   → data: ItemWithRentalDatesDto[]
                    - section 미지정  → data: RenterRentalResponse { ongoing[], ended[] }
                    """
    )
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "200", description = "조회 성공",
                    content = @Content(mediaType = "application/json",
                            examples = {
                                    @ExampleObject(name = "전체 응답", value = """
                                            {
                                              "code": "RENTAL-LIST-RENTER-200",
                                              "message": "대여자 이력 목록을 불러왔습니다.",
                                              "data": {
                                                "ongoing": [
                                                  { "itemId": 201, "title": "시그마 30mm F1.4", "name": "SIGMA 30mm F1.4",
                                                    "imageKey": "items/201.jpg", "dailyRentAmount": 7000, "damageCompAmount": 200000, "lateFeeAmt": 2000,
                                                    "startAt": "2025-09-16T12:00:00", "dueAt": "2025-09-19T12:00:00" }
                                                ],
                                                "ended": [
                                                  { "itemId": 202, "title": "아이패드 프로 11", "name": "iPad Pro 11",
                                                    "imageKey": "items/202.jpg", "dailyRentAmount": 15000, "damageCompAmount": 500000, "lateFeeAmt": 3000,
                                                    "startAt": "2025-08-20T09:00:00", "dueAt": "2025-08-22T09:00:00" }
                                                ]
                                              }
                                            }"""),
                                    @ExampleObject(name = "section=ongoing", value = """
                                            {
                                              "code": "RENTAL-LIST-RENTER-200",
                                              "message": "대여자 이력 목록을 불러왔습니다.",
                                              "data": [
                                                { "itemId": 201, "title": "시그마 30mm F1.4", "name": "SIGMA 30mm F1.4",
                                                  "imageKey": "items/201.jpg", "dailyRentAmount": 7000, "damageCompAmount": 200000, "lateFeeAmt": 2000,
                                                  "startAt": "2025-09-16T12:00:00", "dueAt": "2025-09-19T12:00:00" }
                                              ]
                                            }"""),
                                    @ExampleObject(name = "section=ended", value = """
                                            {
                                              "code": "RENTAL-LIST-RENTER-200",
                                              "message": "대여자 이력 목록을 불러왔습니다.",
                                              "data": [
                                                { "itemId": 202, "title": "아이패드 프로 11", "name": "iPad Pro 11",
                                                  "imageKey": "items/202.jpg", "dailyRentAmount": 15000, "damageCompAmount": 500000, "lateFeeAmt": 3000,
                                                  "startAt": "2025-08-20T09:00:00", "dueAt": "2025-08-22T09:00:00" }
                                              ]
                                            }""")
                            }
                    )
            )
    })
    ApiResponse<?> getRenterRentals(
            @Parameter(hidden = true) @AuthenticationPrincipal CustomUserDetails userDetails,
            @Parameter(description = "반환 섹션 필터 (ongoing | ended)", example = "ongoing")
            @RequestParam(value = "section", required = false) String section
    );
}