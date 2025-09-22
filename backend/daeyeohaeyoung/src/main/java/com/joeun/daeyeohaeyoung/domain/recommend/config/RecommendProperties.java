package com.joeun.daeyeohaeyoung.domain.recommend.config;

import com.joeun.daeyeohaeyoung.domain.user.entity.ActionType;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.EnumMap;
import java.util.Map;

@Getter
@Setter
@ConfigurationProperties(prefix = "recommend")
public class RecommendProperties {

    private Map<ActionType, Double> actionWeights = new EnumMap<>(Map.of(
            ActionType.VIEW,   0.2,
            ActionType.CLICK,  0.5,
            ActionType.RENTAL, 2.0,
            ActionType.REVIEW, 1.0
    ));

    // 시간 감쇠(시간당 람다): 0.05면 약 20시간 지나면 ~e^-1
    private double timeDecayLambdaPerHour = 0.05;

    private boolean mbprOnlineStepEnabled = false;
    private double mbprLr = 0.05;
    private double mbprLambdaB = 1.0;
    private double mbprLambdaU = 2.5e-3;
    private double mbprLambdaPos = 2.5e-3;
    private double mbprLambdaNeg = 2.5e-4;
    private int mbprNegativesPerPos = 2;

    // MBPR 신뢰도 가중치 c_ui = 1 + alpha * log(r_ui / beta)
    private double mbprAlpha = 0.10;

    // r_ui 대략적 기준치 (로그 스케일 기준)
    private double mbprBeta  = 10.0;

    // 과도한 가중 방지용 클램프
    private double mbprCMin  = 0.5;
    private double mbprCMax  = 5.0;
}