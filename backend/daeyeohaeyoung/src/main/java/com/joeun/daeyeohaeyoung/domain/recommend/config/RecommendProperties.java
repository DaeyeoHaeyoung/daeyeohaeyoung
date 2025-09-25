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

    // 벡터 차원
    private int vectorDim = 64;

    // ES 관련 설정
    private Es es = new Es();

    @Getter @Setter
    public static class Es {
        private String itemIndex = "items";
    }

    private Map<ActionType, Double> actionWeights = new EnumMap<>(Map.of(
            ActionType.VIEW,   0.2,
            ActionType.CLICK,  0.5,
            ActionType.RENTAL, 2.0,
            ActionType.REVIEW, 1.0
    ));

    private double timeDecayLambdaPerHour = 0.05;

    private boolean mbprOnlineStepEnabled = false;
    private double mbprLr = 0.05;
    private double mbprLambdaB = 1.0;
    private double mbprLambdaU = 2.5e-3;
    private double mbprLambdaPos = 2.5e-3;
    private double mbprLambdaNeg = 2.5e-4;
    private int mbprNegativesPerPos = 2;

    private double mbprAlpha = 0.10;
    private double mbprBeta  = 10.0;
    private double mbprCMin  = 0.5;
    private double mbprCMax  = 5.0;
}