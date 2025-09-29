package com.joeun.daeyeohaeyoung.domain.item.api;

import com.joeun.daeyeohaeyoung.domain.item.dto.ItemCreateRequest;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemResponse;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemUpdateRequest;
import com.joeun.daeyeohaeyoung.global.security.CustomUserDetails;
import com.joeun.daeyeohaeyoung.global.web.ApiResponse;
import com.joeun.daeyeohaeyoung.global.web.wrappers.item.ItemResponseListWrapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.parameters.RequestBody;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

@Tag(name = "아이템 API", description = "아이템(게시글) 관련 API")
public interface ItemApi {

    @Operation(summary = "아이템 등록", description = "새 아이템(게시글)을 등록합니다.")
    @RequestBody(
            required = true,
            content = @Content(
                    mediaType = "application/json",
                    schema = @Schema(implementation = ItemCreateRequest.class),
                    examples = @ExampleObject(
                            name = "아이템 등록 요청 예시",
                            value = """
                {
                  "title": "맥북 13인치 대여",
                  "name": "MacBook Pro 13",
                  "description": "M1 Pro, 배터리 양호",
                  "dailyRentAmount": 15000,
                  "damageCompAmount": 400000,
                  "lateFeeAmt": 3000,
                  "imageKey": "items/123-macbook.jpg",
                  "maxRentalDays":5,
                  "location": {
                    "lat": 37.5665,
                    "lng": 126.9780
                  }
                }
                """
                    )
            )
    )
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "201",
                    description = "아이템 생성 성공",
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    name = "아이템 생성 성공 예시",
                                    value = """
                    {
                      "code": "ITEM-001",
                      "message": "게시글이 업로드되었습니다.",
                      "data": {
                        "id": 10,
                        "ownerId": 1,
                        "title": "맥북 13인치 대여",
                        "name": "MacBook Pro 13",
                        "dailyRentAmount": 15000,
                        "damageCompAmount": 400000,
                        "lateFeeAmt": 3000,
                        "status": "AVAILABLE",
                        "maxRentalDays":5,
                        "location": {
                          "lat": 37.5665,
                          "lng": 126.9780
                        },
                        "createdAt": "2025-09-11T10:00:00Z",
                        "ownerName": "홍길동",
                        "ownerReliabilityTemp": 36.5
                      }
                    }
                    """
                            )
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "400",
                    description = "유효성 실패",
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    value = """
                    { "code":"ITEM-ERR-005","message":"대여 금액이 유효하지 않습니다." }
                    """
                            )
                    )
            )
    })
    ApiResponse<ItemResponse> createItem(
            ItemCreateRequest request,
            @Parameter(hidden = true) @AuthenticationPrincipal CustomUserDetails userDetails
    );

    @Operation(summary = "아이템 상세 조회", description = "아이템 ID로 상세 정보를 조회합니다.")
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "200",
                    description = "조회 성공",
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    name = "아이템 조회 성공 예시",
                                    value = """
                    {
                      "code": "ITEM-002",
                      "message": "게시글 상세정보가 조회되었습니다.",
                      "data": {
                        "id": 10,
                        "ownerId": 1,
                        "title": "맥북 13인치 대여",
                        "name": "MacBook Pro 13",
                        "dailyRentAmount": 15000,
                        "damageCompAmount": 400000,
                        "lateFeeAmt": 3000,
                        "status": "AVAILABLE",
                        "maxRentalDays":5,
                        "location": {
                          "lat": 37.5665,
                          "lng": 126.9780
                        },
                        "createdAt": "2025-09-11T10:00:00Z",
                        "ownerName": "홍길동",
                        "ownerReliabilityTemp": 36.5
                      }
                    }
                    """
                            )
                    )
            )
    })
    public ApiResponse<ItemResponse> getItem(@PathVariable Long id,
                                             @AuthenticationPrincipal CustomUserDetails userDetails
                                             );

    @Operation(summary = "아이템 목록 조회", description = "아이템(게시글) 목록을 커서 기반 페이지네이션으로 조회합니다.")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "성공",
            content = @Content(schema = @Schema(implementation = ItemResponseListWrapper.class))
    )
    public ApiResponse<List<ItemResponse>> getItems(@AuthenticationPrincipal CustomUserDetails userDetails,
                                                    @RequestParam(required = false) Long cursorId,
                                                    @RequestParam(defaultValue = "10") int size);

    @Operation(summary = "추천 아이템 조회", description = "추천 알고리즘 기반으로 아이템(게시글) 목록을 커서 기반 페이지네이션으로 조회합니다.")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "성공",
            content = @Content(schema = @Schema(implementation = ItemResponseListWrapper.class))
    )
    public ApiResponse<List<ItemResponse>> getRecommendItems(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) Long cursorId,
            @RequestParam(defaultValue = "10") int size);

    @Operation(summary = "아이템 수정", description = "아이템(게시글) 정보를 수정합니다.")
    @RequestBody(
            required = true,
            content = @Content(
                    mediaType = "application/json",
                    schema = @Schema(implementation = ItemUpdateRequest.class),
                    examples = @ExampleObject(
                            name = "아이템 수정 요청 예시",
                            value = """
                {
                  "title": "맥북 13인치 대여 - 배터리 교체",
                  "name": "MacBook Pro 13",
                  "description": "배터리 교체 완료",
                  "dailyRentAmount": 16000,
                  "damageCompAmount": 450000,
                  "lateFeeAmt": 3500,
                  "imageKey": "items/123-macbook-new.jpg",
                  "status": "AVAILABLE",
                  "location": {
                    "lat": 37.5651,
                    "lng": 126.9895
                  }
                }
                """
                    )
            )
    )
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "200",
                    description = "수정 성공",
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    name = "아이템 수정 성공 예시",
                                    value = """
                    {
                      "code": "ITEM-003",
                      "message": "게시글이 수정되었습니다.",
                      "data": {
                        "id": 10,
                        "ownerId": 1,
                        "title": "맥북 13인치 대여 - 배터리 교체",
                        "name": "MacBook Pro 13",
                        "dailyRentAmount": 16000,
                        "damageCompAmount": 450000,
                        "lateFeeAmt": 3500,
                        "status": "AVAILABLE",
                        "location": {
                          "lat": 37.5651,
                          "lng": 126.9895
                        },
                        "updatedAt": "2025-09-12T10:00:00Z",
                        "ownerName": "홍길동",
                        "ownerReliabilityTemp": 36.5
                      }
                    }
                    """
                            )
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "403",
                    description = "소유자 아님",
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    value = """
                    { "code":"ITEM-ERR-003","message":"아이템 소유자가 아닙니다." }
                    """
                            )
                    )
            )
    })
    ApiResponse<ItemResponse> updateItem(
            Long id,
            ItemUpdateRequest request,
            @Parameter(hidden = true) @AuthenticationPrincipal CustomUserDetails userDetails
    );

    @Operation(summary = "아이템 삭제", description = "아이템(게시글)을 소프트 삭제합니다.")
    @ApiResponses(value = {
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "204",
                    description = "삭제 성공 (No Content)",
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    name = "아이템 삭제 성공 예시",
                                    value = """
                    {
                      "code": "ITEM-004",
                      "message": "게시글이 삭제되었습니다."
                    }
                    """
                            )
                    )
            ),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(
                    responseCode = "403",
                    description = "소유자 아님",
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    value = """
                    { "code":"ITEM-ERR-003","message":"아이템 소유자가 아닙니다." }
                    """
                            )
                    )
            )
    })
    ApiResponse<Void> deleteItem(
            Long id,
            @Parameter(hidden = true) @AuthenticationPrincipal CustomUserDetails userDetails
    );
}
