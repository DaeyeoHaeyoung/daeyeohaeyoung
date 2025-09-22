package com.joeun.daeyeohaeyoung.domain.finance.Scheduler;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class SettlementScheduler {

  private final JobLauncher jobLauncher;
  private final Job releaseJob;   // 기존 정산 Job
  private final Job lateFeeJob;   // ⬅️ 방금 만든 연체료 Job

  @Scheduled(cron = "0 16 14 * * *", zone = "Asia/Seoul")
  public void schedule() throws Exception {
    // 1) 정산
    JobParameters p1 = new JobParametersBuilder()
        .addLong("ts", System.currentTimeMillis())  // 각 Job 인스턴스 구분
        .toJobParameters();
    try {
      var exec1 = jobLauncher.run(releaseJob, p1);
      log.info("[releaseJob] status={}, exit={}", exec1.getStatus(), exec1.getExitStatus());
    } catch (Exception e) {
      log.error("[releaseJob] run failed", e);
      // 실패해도 아래 lateFeeJob 계속 실행하고 싶으면 catch에서 계속 진행
    }

    // 2) 연체료
    JobParameters p2 = new JobParametersBuilder()
        .addLong("ts", System.currentTimeMillis())
        .toJobParameters();
    try {
      var exec2 = jobLauncher.run(lateFeeJob, p2);
      log.info("[lateFeeJob] status={}, exit={}", exec2.getStatus(), exec2.getExitStatus());
    } catch (Exception e) {
      log.error("[lateFeeJob] run failed", e);
    }
  }
}