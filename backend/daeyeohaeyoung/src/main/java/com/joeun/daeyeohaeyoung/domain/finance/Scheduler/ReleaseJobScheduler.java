package com.joeun.daeyeohaeyoung.domain.finance.Scheduler;

import lombok.RequiredArgsConstructor;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@EnableScheduling
public class ReleaseJobScheduler {

  private final JobLauncher jobLauncher;
  private final Job releaseJob;

  @Scheduled(cron = "0 5 0 * * *", zone = "Asia/Seoul")
  public void schedule() throws Exception {
    JobParameters params = new JobParametersBuilder()
        .addLong("ts", System.currentTimeMillis()) // 중복 실행 방지
        .toJobParameters();
    jobLauncher.run(releaseJob, params);
  }
}