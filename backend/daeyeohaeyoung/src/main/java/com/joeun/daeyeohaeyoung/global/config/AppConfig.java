package com.joeun.daeyeohaeyoung.global.config;

import com.joeun.daeyeohaeyoung.global.config.props.AppAwsProperties;
import com.joeun.daeyeohaeyoung.global.config.props.AppS3Properties;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.auditing.DateTimeProvider;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@Configuration
@EnableJpaAuditing(dateTimeProviderRef = "kstDateTimeProvider")
@EnableConfigurationProperties({AppAwsProperties.class, AppS3Properties.class})
public class AppConfig {

  @Bean
  public DateTimeProvider kstDateTimeProvider() {
    ZoneId KST = ZoneId.of("Asia/Seoul");
    return () -> Optional.of(LocalDateTime.now(KST));
  }

}