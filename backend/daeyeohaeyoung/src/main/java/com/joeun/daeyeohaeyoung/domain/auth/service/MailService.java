package com.joeun.daeyeohaeyoung.domain.auth.service;

import com.joeun.daeyeohaeyoung.domain.auth.dto.VerifyMailResponse;
import com.joeun.daeyeohaeyoung.domain.auth.repository.MailValidRepository;
import jakarta.annotation.PostConstruct;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.util.StreamUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.NoSuchElementException;
import java.util.Random;

@Slf4j
@Service
@RequiredArgsConstructor
public class MailService {

    private final JavaMailSender javaMailSender;
    private final MailValidRepository mailValidRepository;

    @Value("${spring.mail.auth-code-expiration-millis}")
    private long authCodeExpireTime;

    @Value("${spring.mail.template}")
    private Resource templateResource;

    private String htmlTemplate;

    @PostConstruct
    void loadTemplate() throws IOException {
        try (var in = templateResource.getInputStream()) {
            htmlTemplate = StreamUtils.copyToString(in, StandardCharsets.UTF_8);
        }
    }

    public void sendMail(String toMail) {
        log.info("Send mail to {}", toMail);

        String title = "[대여해영] 이메일 인증 코드";
        String code = createRandomKey();
        try {
            MimeMessage message = createHtmlEmail(toMail, title, code);
            javaMailSender.send(message);
            mailValidRepository.setMailValidation(toMail, code, Duration.ofMillis(authCodeExpireTime));
        } catch (Exception e) {
            log.error("Failed to send mail", e);
            throw new RuntimeException("Failed to send mail");
        }
    }

    public VerifyMailResponse verifyMail(String toMail, String authCode) {
        log.info("Verify mail to {}", toMail);

        String redisAuthCode = mailValidRepository.getMailValidation(toMail);
        if (redisAuthCode == null) {
            log.error("Auth code is expired");
            throw new NoSuchElementException("Auth code is expired");
        }

        return VerifyMailResponse.builder()
                .isVerified(authCode.equals(redisAuthCode))
                .build();
    }

    private String createRandomKey() {
        int length = 6;
        try {
            Random random = SecureRandom.getInstanceStrong();
            StringBuilder key = new StringBuilder();
            for (int i = 0; i < length; i++) {
                key.append(random.nextInt(10));
            }
            return key.toString();
        } catch (NoSuchAlgorithmException e) {
            log.error("Failed to create random key", e);
            throw new RuntimeException("Failed to create random key");
        }
    }

    private MimeMessage createHtmlEmail(String toMail, String subject, String code) throws Exception {
        MimeMessage mime = javaMailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(
                mime,
                MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                StandardCharsets.UTF_8.name()
        );

        helper.setTo(toMail);
        helper.setSubject(subject);
        helper.setFrom("no-reply@daeyeohaeyoung.com", "대여해영");

        helper.setText(buildPlain(code), buildHtml(code));
        return mime;
    }

    private String buildPlain(String code) {
        return """
           대여해영 이메일 인증코드

           아래 인증코드를 입력해 주세요.
           인증코드: %s

           본 코드는 유효시간 내에만 사용 가능합니다.
           """.formatted(code);
    }

    private String buildHtml(String code) {
        return htmlTemplate.replace("{{CODE}}", code);
    }
}
