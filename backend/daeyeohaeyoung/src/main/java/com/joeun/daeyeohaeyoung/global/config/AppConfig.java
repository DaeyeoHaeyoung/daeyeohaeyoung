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
import org.springframework.retry.annotation.EnableRetry;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

@Configuration
@EnableJpaAuditing(dateTimeProviderRef = "kstDateTimeProvider")
@EnableConfigurationProperties({AppAwsProperties.class, AppS3Properties.class})
@EnableAsync
@EnableRetry
@EnableScheduling
public class AppConfig {
    @Bean
    public Executor taskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(5);
        executor.setMaxPoolSize(10);
        executor.setQueueCapacity(500);
        executor.setThreadNamePrefix("event-async-");
        executor.initialize();
        return executor;
    }

      @Bean
  public DateTimeProvider kstDateTimeProvider() {
    ZoneId KST = ZoneId.of("Asia/Seoul");
    return () -> Optional.of(LocalDateTime.now(KST));
  }

}