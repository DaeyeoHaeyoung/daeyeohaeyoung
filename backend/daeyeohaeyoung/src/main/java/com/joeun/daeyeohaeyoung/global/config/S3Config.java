package com.joeun.daeyeohaeyoung.global.config;

import com.joeun.daeyeohaeyoung.global.config.props.AppAwsProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

@Configuration
@RequiredArgsConstructor
public class S3Config {

    private final AppAwsProperties awsProps;

    @Bean
    public AwsCredentialsProvider awsCredentialsProvider() {
        var cred = awsProps.credentials();
        return StaticCredentialsProvider.create(
                AwsBasicCredentials.create(cred.accessKey(), cred.secretKey())
        );
    }

    @Bean
    public Region awsRegion() {
        return Region.of(awsProps.region());
    }

    @Bean
    public S3Client s3Client(AwsCredentialsProvider creds, Region region) {
        return S3Client.builder().credentialsProvider(creds).region(region).build();
    }

    @Bean
    public S3Presigner s3Presigner(AwsCredentialsProvider creds, Region region) {
        return S3Presigner.builder().credentialsProvider(creds).region(region).build();
    }
}
