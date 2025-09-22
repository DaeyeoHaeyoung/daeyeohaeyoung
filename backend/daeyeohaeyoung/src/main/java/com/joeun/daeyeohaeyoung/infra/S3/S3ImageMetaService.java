package com.joeun.daeyeohaeyoung.infra.S3;

import com.joeun.daeyeohaeyoung.domain.rental.contract.RentalContractPayload;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;

import java.util.Base64;
import java.util.HexFormat;

@Component
@RequiredArgsConstructor
public class S3ImageMetaService {

    private final S3Client s3; // AWS SDK v2 Bean

    public RentalContractPayload.ImageMeta headObject(String bucket, String key) {
        HeadObjectResponse h = s3.headObject(HeadObjectRequest.builder()
                .bucket(bucket).key(key).build());

        String versionId = h.versionId(); // 버전닝 켜져있어야 값 나옴
        Long size = h.contentLength();
        String contentType = h.contentType();

        // AWS SDK v2 체크섬: x-amz-checksum-sha256 헤더 -> response.checksumSHA256()
        // 일부 리전/버킷 설정에 따라 null일 수 있음(Enable Checksum 필요)
        String checksumB64 = h.checksumSHA256();
        String checksumHex = (checksumB64 != null)
                ? HexFormat.of().formatHex(Base64.getDecoder().decode(checksumB64))
                : null;

        return new RentalContractPayload.ImageMeta(
                bucket, key, versionId, checksumHex, size, contentType
        );
    }
}
