package com.joeun.daeyeohaeyoung.global.config;

import com.joeun.daeyeohaeyoung.domain.finance.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.repeat.RepeatStatus;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
@RequiredArgsConstructor
@EnableScheduling
public class LateFeeBatchConfig {

  private final PaymentService lateFeeService;
  private final PlatformTransactionManager transactionManager;

  @Bean
  public Job lateFeeJob(JobRepository jobRepository, Step lateFeeStep) {
    return new JobBuilder("lateFeeJob", jobRepository)
        .start(lateFeeStep)
        .build();
  }

  @Bean
  public Step lateFeeStep(JobRepository jobRepository) {
    return new StepBuilder("lateFeeStep", jobRepository)
        .tasklet((contribution, chunkContext) -> {
          // 핵심 로직: 서비스 한 줄 호출 (요청 DTO 없음, 실제 이체까지 수행)
          lateFeeService.chargeAllOverdueLateFees();
          return RepeatStatus.FINISHED;
        }, transactionManager)
        .build();
  }
}