package com.joeun.daeyeohaeyoung.domain.file.service;

import com.joeun.daeyeohaeyoung.domain.file.exception.FileException;
import com.joeun.daeyeohaeyoung.domain.file.web.FileErrCode;
import com.joeun.daeyeohaeyoung.global.common.PresignResponse;
import com.joeun.daeyeohaeyoung.global.config.props.AppS3Properties;
import com.joeun.daeyeohaeyoung.global.storage.ImageStoragePort;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.exception.SdkClientException;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedPutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.time.Duration;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class S3ImageStorage implements ImageStoragePort {

    private final S3Presigner presigner;
    private final AppS3Properties s3Props; // bucket, defaultPrefix, urlExpiresMinutes

    @Override
    public PresignResponse getUploadPresignedUrl(Long userId, String fileName) {
        if (userId == null || userId <= 0) throw new FileException(FileErrCode.INVALID_REQUEST, "userId가 유효하지 않습니다.");
        if (fileName == null || fileName.isBlank()) throw new FileException(FileErrCode.INVALID_REQUEST, "filename이 비어 있습니다.");
        assertBucketConfigured();

        try {
            String ext = extractExt(fileName);                 // 확장자만 사용
            String key = buildKey(userId, ext);                // ✅ baseName 사용 안 함

            PutObjectRequest put = PutObjectRequest.builder()
                    .bucket(s3Props.bucket())
                    .key(key)
                    .contentType(contentType(ext))
                    .build();

            PutObjectPresignRequest preq = PutObjectPresignRequest.builder()
                    .signatureDuration(Duration.ofMinutes(s3Props.resolvedExpiresMinutes()))
                    .putObjectRequest(put)
                    .build();

            String url = presigner.presignPutObject(preq).url().toString();
            return PresignResponse.builder().key(key).url(url).build();

        } catch (S3Exception e) {
            throw new FileException(mapS3ToErrCode(e), e);
        } catch (SdkClientException e) {
            throw new FileException(FileErrCode.S3_COMMUNICATION_ERROR, e.getMessage(), e);
        } catch (RuntimeException e) {
            throw new FileException(FileErrCode.PRESIGN_GENERATION_FAILED, e.getMessage(), e);
        }
    }

    // 2) 헬퍼: 확장자만 뽑기
    private String extractExt(String filename) {
        int d = filename.lastIndexOf('.');
        return (d > 0 && d < filename.length() - 1) ? filename.substring(d + 1) : "";
    }

    // 3) 헬퍼: 키 생성 규칙 변경 (원본명 제거)
    private String buildKey(Long userId, String ext) {
        String date = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
        String uuid = UUID.randomUUID().toString().replace("-", "");
        String prefix = normalize(s3Props.defaultPrefix());
        prefix = prefix.isEmpty() ? "" : prefix + "/";

        String body = "%s/%d/%s".formatted(date, userId, uuid);
        return (ext == null || ext.isBlank())
                ? prefix + body
                : prefix + body + "." + ext.toLowerCase();
    }


    @Override
    public String getDownloadPresignedUrl(String key) {
        if (key == null || key.isBlank()) {
            throw new FileException(FileErrCode.INVALID_REQUEST, "key가 비어 있습니다.");
        }
        assertBucketConfigured();

        try {
            GetObjectRequest get = GetObjectRequest.builder()
                    .bucket(s3Props.bucket())
                    .key(key)
                    .responseContentDisposition("inline")
                    .responseContentType(contentType(ext(key)))
                    .build();

            GetObjectPresignRequest greq = GetObjectPresignRequest.builder()
                    .signatureDuration(Duration.ofMinutes(s3Props.resolvedExpiresMinutes()))
                    .getObjectRequest(get)
                    .build();

            PresignedGetObjectRequest presigned = presigner.presignGetObject(greq);
            return presigned.url().toString();

        } catch (S3Exception e) {
            log.error("S3 error while presigning GET (bucket={}, key={}): {}",
                    s3Props.bucket(), key,
                    e.awsErrorDetails() != null ? e.awsErrorDetails().errorMessage() : e.getMessage(), e);
            throw new FileException(mapS3ToErrCode(e), e);
        } catch (SdkClientException e) {
            log.error("AWS SDK client error while presigning GET (bucket={}, key={}): {}",
                    s3Props.bucket(), key, e.getMessage(), e);
            throw new FileException(FileErrCode.S3_COMMUNICATION_ERROR, e.getMessage(), e);
        } catch (RuntimeException e) {
            log.error("Unexpected error while presigning GET (bucket={}, key={}): {}",
                    s3Props.bucket(), key, e.getMessage(), e);
            throw new FileException(FileErrCode.PRESIGN_GENERATION_FAILED, e.getMessage(), e);
        }
    }

    /* ---------- helpers ---------- */

    private void assertBucketConfigured() {
        if (s3Props == null || s3Props.bucket() == null || s3Props.bucket().isBlank()) {
            throw new FileException(FileErrCode.BUCKET_NOT_CONFIGURED, "app.s3.bucket 설정이 누락되었습니다.");
        }
    }

    private record NameParts(String base, String ext) {}
    private NameParts split(String filename) {
        if (filename == null || filename.isBlank()) return new NameParts("file", "");
        int d = filename.lastIndexOf('.');
        return (d > 0 && d < filename.length() - 1)
                ? new NameParts(filename.substring(0, d), filename.substring(d + 1))
                : new NameParts(filename, "");
    }

    private String ext(String key) {
        int i = key.lastIndexOf('.');
        return (i > 0 && i < key.length() - 1) ? key.substring(i + 1) : "";
    }

    private String contentType(String e) {
        if (e == null) e = "";
        return switch (e.toLowerCase()) {
            case "jpg", "jpeg" -> "image/jpeg";
            case "png"         -> "image/png";
            case "gif"         -> "image/gif";
            case "webp"        -> "image/webp";
            default            -> "application/octet-stream";
        };
    }

    private String sanitize(String s) {
        s = (s == null ? "file" : s).replaceAll("[/\\\\]+", " ");
        s = s.trim().replaceAll("\\s+", "-");
        return s.length() > 60 ? s.substring(0, 60) : s;
    }

    private String buildKey(Long userId, String base, String ext) {
        String date = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
        String uuid = UUID.randomUUID().toString();
        String prefix = normalize(s3Props.defaultPrefix());
        prefix = prefix.isEmpty() ? "" : prefix + "/";
        String body = "%s/%d-%s-%s".formatted(date, userId, uuid, base);
        return (ext == null || ext.isBlank()) ? prefix + body : prefix + body + "." + ext;
    }

    private String normalize(String s) {
        return (s == null || s.isBlank()) ? "" : s.replaceAll("^/+", "").replaceAll("/+$", "");
    }

    private FileErrCode mapS3ToErrCode(S3Exception e) {
        int status = e.statusCode();
        return switch (status) {
            case 403 -> FileErrCode.S3_ACCESS_DENIED;
            case 404 -> FileErrCode.S3_KEY_NOT_FOUND;   // presign 시점엔 드묾
            case 400 -> FileErrCode.SIGNATURE_MISMATCH; // 헤더/만료/메서드 확인
            default  -> FileErrCode.S3_COMMUNICATION_ERROR;
        };
    }
}
