package com.joeun.daeyeohaeyoung.domain.finance.config;

import com.joeun.daeyeohaeyoung.domain.finance.service.PaymentService;
import lombok.RequiredArgsConstructor;

import org.springframework.batch.core.Job;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.repeat.RepeatStatus;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.step.builder.StepBuilder;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
@RequiredArgsConstructor
@EnableScheduling
public class ReleaseBatchConfig {

  private final PaymentService paymentService;
  private final PlatformTransactionManager transactionManager;

  @Bean
  public Job releaseJob(JobRepository jobRepository, Step releaseStep) {
    return new JobBuilder("releaseJob", jobRepository)
        .start(releaseStep)
        .build();
  }

  @Bean
  public Step releaseStep(JobRepository jobRepository) {
    return new StepBuilder("releaseStep", jobRepository)
        .tasklet((contribution, chunkContext) -> {
          // 핵심 로직: 기존 서비스 호출 한 줄
          paymentService.releaseAllDue();
          return RepeatStatus.FINISHED;
        }, transactionManager)
        .build();
  }
}