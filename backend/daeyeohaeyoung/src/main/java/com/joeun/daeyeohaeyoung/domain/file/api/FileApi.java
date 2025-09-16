package com.joeun.daeyeohaeyoung.domain.file.api;

import com.joeun.daeyeohaeyoung.domain.file.dto.PhotoUrlResponse;
import com.joeun.daeyeohaeyoung.domain.file.dto.UploadPresignRequest;
import com.joeun.daeyeohaeyoung.global.common.PresignResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.parameters.RequestBody;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "사진 API", description = "S3 파일 업로드/조회 API (Presigned URL)")
public interface FileApi {

    @Operation(
            summary = "업로드용 Presigned URL 발급",
            description = """
                    프론트가 S3에 직접 PUT 업로드할 수 있도록 Presigned URL을 발급합니다.
                    - 응답의 `key`는 DB에 저장하세요.
                    - 업로드 시 `Content-Type` 헤더는 실제 파일 MIME(`file.type`)과 동일해야 합니다.
                    """
    )
    @ApiResponse(responseCode = "200", description = "발급 성공",
            content = @Content(schema = @Schema(implementation = PresignResponse.class),
                    examples = @ExampleObject(value = """
                            {
                              "key": "uploads/2025/09/15/1-7b6d7a16-…-camera_2025-09-15.jpg",
                              "url": "https://daeyeo-item.s3.us-east-1.amazonaws.com/uploads/2025/09/15/1-…?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=…&X-Amz-Expires=600&X-Amz-Signature=…"
                            }
                            """)))
    PresignResponse presignUpload(
            @RequestBody(required = true,
                    content = @Content(schema = @Schema(implementation = UploadPresignRequest.class),
                            examples = @ExampleObject(value = """
                                    {
                                      "userId": 1,
                                      "filename": "camera_2025-09-15.jpg"
                                    }
                                    """)))
            UploadPresignRequest req
    );

    @Operation(
            summary = "photoKey → 즉시 보기 URL 변환",
            description = """
                    저장해 둔 S3 객체 키(photoKey)를 즉시 접근 가능한 Presigned GET URL로 변환합니다.
                    - 응답의 `url`을 <img src="..."> 등으로 바로 사용하세요.
                    - URL은 만료 시간 내에서만 유효합니다.
                    """
    )
    @ApiResponse(responseCode = "200", description = "변환 성공",
            content = @Content(schema = @Schema(implementation = PhotoUrlResponse.class),
                    examples = @ExampleObject(value = """
                            {
                              "key": "uploads/2025/09/15/1-7b6d…-camera_2025-09-15.jpg",
                              "url": "https://daeyeo-item.s3.us-east-1.amazonaws.com/uploads/2025/09/15/1-…?X-Amz-Expires=600&X-Amz-Signature=…"
                            }
                            """)))
    PhotoUrlResponse resolvePhotoUrl(
            @Parameter(description = "S3 객체 키(photoKey)", required = true,
                    example = "uploads/2025/09/15/1-7b6d…-camera_2025-09-15.jpg")
            String key
    );
}
