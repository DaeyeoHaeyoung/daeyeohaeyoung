package com.joeun.daeyeohaeyoung.domain.recommend.service;

import com.joeun.daeyeohaeyoung.domain.recommend.config.RecommendProperties;
import com.joeun.daeyeohaeyoung.domain.recommend.repository.VectorStore;
import com.joeun.daeyeohaeyoung.domain.recommend.util.Vectors;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class VectorService {
    private static final int DIM = 64; // 아이템/유저 임베딩 차원(ES/학습과 동일하게)

    private final VectorStore vectorStore;
    private final RecommendProperties props;

    /** 배치 이벤트를 처리: 유저 벡터 실시간 업데이트 + (옵션)MBPR 한두 스텝 */
    public void updateVectors(List<UserActionEvent> batch) {
        if (batch == null || batch.isEmpty()) return;

        // 1) 유저별 그룹핑
        Map<Long, List<UserActionEvent>> byUser =
                batch.stream().collect(Collectors.groupingBy(UserActionEvent::getUserId));

        // 2) 각 유저에 대해 r_ui 집계 → 유저벡터 합성
        for (Map.Entry<Long, List<UserActionEvent>> e : byUser.entrySet()) {
            long userId = e.getKey();
            List<UserActionEvent> events = e.getValue();

            // (u,i) 단위로 r_ui 합산
            Map<Long, Double> rui = new HashMap<>(); // itemId -> r_ui

            for (UserActionEvent ev : events) {
                long itemId = ev.getItemId();
                double weight = props.getActionWeights()
                        .getOrDefault(ev.getActionType(), 0.0);
                if (weight == 0.0) continue;

                double ageHours = Math.max(0,
                        Duration.between(ev.getTimestamp(), LocalDateTime.now()).toMinutes() / 60.0);
                double decay = Math.exp(-props.getTimeDecayLambdaPerHour() * ageHours);

                double contrib = weight * (ev.getActionValue() != null ? ev.getActionValue() : 1.0) * decay;
                rui.merge(itemId, contrib, Double::sum);
            }

            if (rui.isEmpty()) continue;

            // 유저 벡터 합성: sum_i r_ui * q_i  (정규화)
            float[] userVec = new float[DIM];
            for (Map.Entry<Long, Double> it : rui.entrySet()) {
                long itemId = it.getKey();
                double r = it.getValue();
                float[] qi = vectorStore.getItemVector(itemId, DIM);
                if (qi == null) continue;
                Vectors.addScaled(userVec, (float) r, qi);
            }
            Vectors.normalizeL2(userVec);
            vectorStore.setUserVector(userId, userVec);

            // (선택) MBPR 온라인 스텝: 각 (u,i)에 대해 음성 j 몇 개 샘플
            if (props.isMbprOnlineStepEnabled()) {
                for (Map.Entry<Long, Double> it : rui.entrySet()) {
                    long posItem = it.getKey();
                    double r = it.getValue();
                    mbprOneOrTwoSteps(userId, posItem, (float) r);
                }
            }
        }
    }

    /** MBPR 온라인 미세학습: (u,i) 고정, j 네거티브 샘플 몇 개 */
    private void mbprOneOrTwoSteps(long userId, long posItemId, float r_ui) {
        // 하이퍼
        final float lr = (float) props.getMbprLr();
        final float lambdaB = (float) props.getMbprLambdaB();
        final float lambdaU = (float) props.getMbprLambdaU();
        final float lambdaPos = (float) props.getMbprLambdaPos();
        final float lambdaNeg = (float) props.getMbprLambdaNeg();
        final int Kneg = props.getMbprNegativesPerPos();

        // 신뢰도 가중치
        double alpha = props.getMbprAlpha(), beta = props.getMbprBeta();
        double c = 1.0 + alpha * Math.log(Math.max(1e-8, r_ui / beta));
        c = Math.max(props.getMbprCMin(), Math.min(props.getMbprCMax(), c));
        final float c_ui = (float) c;

        // 파라미터 가져오기 (유저/아이템 벡터 & 바이어스)
        float[] Pu = vectorStore.getUserVector(userId, DIM);         // 유저벡터 (Redis)
        float[] Qi = vectorStore.getItemVector(posItemId, DIM);      // 아이템벡터 (ES/Redis 캐시)
        if (Pu == null || Qi == null) return;

        // 바이어스는 간단히 Redis Hash 등에 저장했다 치고, 여기선 0으로 가정
        float b_i = 0f, b_j = 0f;

        float[] qiMinusqj = new float[DIM];

        for (int t=0; t<Kneg; t++) {
            long negItemId = vectorStore.sampleNegativeItem(userId);
            if (negItemId == posItemId) continue;
            if (vectorStore.userHasInteracted(userId, negItemId)) continue;

            float[] Qj = vectorStore.getItemVector(negItemId, DIM);
            if (Qj == null) continue;

            // x = (b_i - b_j) + <P_u, Q_i - Q_j>
            Vectors.sub(qiMinusqj, Qi, Qj);
            float x = (b_i - b_j) + Vectors.dot(Pu, qiMinusqj);
            float s = (float) (1.0 / (1.0 + Math.exp(-x)));
            float delta = c_ui * (1f - s);

            // --- user ---
            float[] dPu = Arrays.copyOf(qiMinusqj, DIM);
            Vectors.scale(dPu, lr * delta);
            Vectors.addScaled(Pu, 1f, dPu);
            Vectors.addScaled(Pu, -lr * (float) lambdaU, Pu);

            // --- item i ---
            float[] dQi = Arrays.copyOf(Pu, DIM);
            Vectors.scale(dQi, lr * delta);
            Vectors.addScaled(Qi, 1f, dQi);
            Vectors.addScaled(Qi, -lr * (float) lambdaPos, Qi);

            // --- item j ---
            float[] dQj = Arrays.copyOf(Pu, DIM);
            Vectors.scale(dQj, -lr * delta);
            Vectors.addScaled(Qj, 1f, dQj);
            Vectors.addScaled(Qj, -lr * (float) lambdaNeg, Qj);

            // 바이어스는 생략했지만, 쓰려면 b_i/b_j도 같은 방식으로 갱신 후 저장
            // m.bI[i] += lr * (  delta - lambdaB * m.bI[i] );
            // m.bI[j] += lr * ( -delta - lambdaB * m.bI[j] );

            // 변경분을 저장(여기선 전체 벡터를 저장/치환)
            vectorStore.applyItemDelta(posItemId, dQi);
            vectorStore.applyItemDelta(negItemId, dQj);
            vectorStore.setUserVector(userId, Pu);
        }
    }
}
