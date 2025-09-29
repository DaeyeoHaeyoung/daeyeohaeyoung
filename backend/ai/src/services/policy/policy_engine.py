
# -*- coding: utf-8 -*-
"""
정책 의사결정 메인 엔진

위험점수를 기반으로 운영 정책에 따른 액션을 결정합니다.
4단계 액션: ALLOW, REVIEW_LIGHT, REVIEW_HARD, BLOCK
"""

from typing import Dict, List, Optional, Tuple

try:
    from src.services.policy.policy_types import PolicyAction, PolicyDecision, PolicyThresholds
    from src.services.policy.policy_rules import PolicyRuleEnhancer
    from src.services.risk.risk_types import RiskAssessment, RiskLevel
    from src.services.rules.rule_engine import RuleResult, RuleType
    from src.core.dependencies import get_logger
    logger = get_logger(__name__)
except ImportError:
    # 스탠드얼론 테스트용
    import logging
    from policy_types import PolicyAction, PolicyDecision, PolicyThresholds
    from policy_rules import PolicyRuleEnhancer
    from risk_evaluator import RiskAssessment, RiskLevel
    from rule_engine import RuleResult, RuleType
    logger = logging.getLogger(__name__)

class PolicyEngine:
    """정책 의사결정 메인 엔진"""
    
    def __init__(self, config: Optional[Dict] = None):
        """정책 엔진 초기화"""
        
        # 기본 설정에서 임계값 로드
        if config:
            self.thresholds = config.get("thresholds", PolicyThresholds.DEFAULT_THRESHOLDS)
        else:
            self.thresholds = PolicyThresholds.DEFAULT_THRESHOLDS
        
        # 룰 강화 처리기 초기화
        self.rule_enhancer = PolicyRuleEnhancer(config)
        
        logger.info(f"정책 엔진 초기화 완료 - 임계값: {self.thresholds}")
    
    def suggest_action(
        self,
        risk_assessment: RiskAssessment,
        model_label: str,
        rule_results: Dict[str, List[RuleResult]]
    ) -> PolicyDecision:
        """위험평가 결과를 기반으로 액션 제안"""
        
        risk_score = risk_assessment.total_risk_score
        original_score = risk_score
        
        # 1. 기본 액션 결정
        base_action = self._determine_base_action(risk_score)
        
        # 2. 룰 기반 정책 강화 적용
        enhanced_action, score_adjustment = self.rule_enhancer.apply_rule_enhancements(
            base_action, risk_score, rule_results
        )
        
        # 3. 모델 예측과 일치성 검사
        final_action, consistency_boost = self._check_model_consistency(
            enhanced_action, model_label, risk_assessment
        )
        
        # 4. 신뢰도 계산
        confidence = self._calculate_confidence(
            risk_assessment, final_action, score_adjustment, consistency_boost
        )
        
        # 5. 위험 요소 추출
        risk_factors = self._extract_risk_factors(risk_assessment, rule_results)
        
        # 6. 결정 근거 생성
        reason = self._generate_reason(
            final_action, original_score, score_adjustment, 
            model_label, risk_factors
        )
        
        # 7. 상세 정보 구성
        details = {
            "original_risk_score": original_score,
            "adjusted_risk_score": original_score + score_adjustment,
            "base_action": base_action.value,
            "enhanced_action": enhanced_action.value,
            "final_action": final_action.value,
            "model_label": model_label,
            "risk_level": risk_assessment.risk_level.value,
            "score_adjustment": score_adjustment,
            "consistency_boost": consistency_boost,
            "rule_enhancements": len([r for rules in rule_results.values() for r in rules]),
            "enhancement_details": self.rule_enhancer.get_enhancement_details(rule_results)
        }
        
        decision = PolicyDecision(
            action=final_action,
            confidence=confidence,
            reason=reason,
            details=details,
            risk_factors=risk_factors
        )
        
        logger.info(f"정책 결정 완료: {final_action.value} (신뢰도: {confidence:.3f})")
        return decision
    
    def _determine_base_action(self, risk_score: float) -> PolicyAction:
        """위험점수 기반 기본 액션 결정"""
        
        if risk_score >= self.thresholds["BLOCK"]:
            return PolicyAction.BLOCK
        elif risk_score >= self.thresholds["REVIEW_HARD"]:
            return PolicyAction.REVIEW_HARD
        elif risk_score >= self.thresholds["REVIEW_LIGHT"]:
            return PolicyAction.REVIEW_LIGHT
        else:
            return PolicyAction.ALLOW
    
    
    def _check_model_consistency(
        self,
        action: PolicyAction,
        model_label: str,
        risk_assessment: RiskAssessment
    ) -> Tuple[PolicyAction, float]:
        """모델 예측과 정책 일치성 검사"""
        
        consistency_boost = 0.0
        final_action = action
        
        # 모델이 스캠 예측 + 높은 위험점수인 경우 강화
        if model_label == "scam" and risk_assessment.risk_level in [RiskLevel.HIGH, RiskLevel.CRITICAL]:
            if action == PolicyAction.REVIEW_LIGHT:
                final_action = PolicyAction.REVIEW_HARD
                consistency_boost = 0.1
            elif action == PolicyAction.ALLOW:
                final_action = PolicyAction.REVIEW_LIGHT
                consistency_boost = 0.05
        
        # 모델이 정상 예측 + 낮은 위험점수인 경우 완화
        elif model_label == "normal" and risk_assessment.risk_level == RiskLevel.LOW:
            if action == PolicyAction.REVIEW_LIGHT:
                final_action = PolicyAction.ALLOW
                consistency_boost = -0.05
        
        return final_action, consistency_boost
    
    def _action_priority(self, action: PolicyAction) -> int:
        """액션 우선순위 (높을수록 강한 액션)"""
        priorities = {
            PolicyAction.ALLOW: 1,
            PolicyAction.REVIEW_LIGHT: 2,
            PolicyAction.REVIEW_HARD: 3,
            PolicyAction.BLOCK: 4
        }
        return priorities.get(action, 0)
    
    def _calculate_confidence(
        self,
        risk_assessment: RiskAssessment,
        final_action: PolicyAction,
        score_adjustment: float,
        consistency_boost: float
    ) -> float:
        """정책 결정 신뢰도 계산"""
        
        # 기본 신뢰도는 위험평가 신뢰도 사용
        base_confidence = risk_assessment.confidence
        
        # 위험점수와 액션의 일치성
        risk_score = risk_assessment.total_risk_score + score_adjustment
        expected_action = self._determine_base_action(risk_score)
        
        if final_action == expected_action:
            consistency_factor = 1.0
        elif abs(self._action_priority(final_action) - self._action_priority(expected_action)) == 1:
            consistency_factor = 0.9  # 한 단계 차이
        else:
            consistency_factor = 0.8  # 두 단계 이상 차이
        
        # 조정 요소 반영
        adjustment_factor = min(1.0, 1.0 + abs(consistency_boost))
        
        # 최종 신뢰도
        confidence = base_confidence * consistency_factor * adjustment_factor
        
        return min(max(confidence, 0.0), 1.0)  # 0~1 범위로 제한
    
    def _extract_risk_factors(
        self,
        risk_assessment: RiskAssessment,
        rule_results: Dict[str, List[RuleResult]]
    ) -> List[str]:
        """주요 위험 요소 추출"""
        
        risk_factors = []
        
        # 위험 수준
        risk_factors.append(f"위험수준: {risk_assessment.risk_level.value.upper()}")
        
        # 탐지된 룰 (신뢰도 높은 순으로 상위 3개)
        all_rules = rule_results.get("all_rules", [])
        if all_rules:
            top_rules = sorted(all_rules, key=lambda x: x.confidence, reverse=True)[:3]
            for rule in top_rules:
                risk_factors.append(f"룰탐지: {rule.rule_name} ({rule.confidence:.2f})")
        
        # 주요 구성요소 기여도
        for comp in risk_assessment.components:
            if comp.contribution > 0.1:  # 기여도 10% 이상
                comp_name = {
                    "model_component": "ML모델",
                    "rule_component": "룰탐지",
                    "account_component": "계정분석"
                }.get(comp.name, comp.name)
                risk_factors.append(f"{comp_name}: {comp.contribution:.3f}")
        
        return risk_factors
    
    def _generate_reason(
        self,
        action: PolicyAction,
        original_score: float,
        score_adjustment: float,
        model_label: str,
        risk_factors: List[str]
    ) -> str:
        """액션 결정 근거 생성"""
        
        reasons = []
        
        # 기본 결정 근거
        adjusted_score = original_score + score_adjustment
        reasons.append(f"위험점수 {adjusted_score:.3f} 기반 {action.value} 결정")
        
        # 모델 예측 일치성
        label_korean = {"normal": "정상", "ad": "광고", "scam": "스캠"}.get(model_label, model_label)
        reasons.append(f"ML모델 예측: {label_korean}")
        
        # 점수 조정 요인
        if abs(score_adjustment) > 0.05:
            reasons.append(f"룰 기반 조정: {score_adjustment:+.3f}")
        
        # 주요 위험 요소 (상위 2개)
        if len(risk_factors) > 1:
            main_factors = risk_factors[1:3]  # 위험수준 제외하고 상위 2개
            if main_factors:
                reasons.append(f"주요 요인: {', '.join(main_factors)}")
        
        return " | ".join(reasons)
    
    def get_action_details(self, decision: PolicyDecision) -> Dict:
        """액션 결정 상세 정보 반환"""
        
        return {
            "action": decision.action.value,
            "confidence": decision.confidence,
            "reason": decision.reason,
            "risk_factors": decision.risk_factors,
            "details": decision.details,
            "recommendations": self._get_action_recommendations(decision.action)
        }
    
    def _get_action_recommendations(self, action: PolicyAction) -> List[str]:
        """액션별 운영 권장사항"""
        
        recommendations = {
            PolicyAction.ALLOW: [
                "정상 게시글로 판단됩니다",
                "일반적인 모니터링으로 충분합니다"
            ],
            PolicyAction.REVIEW_LIGHT: [
                "가벼운 검토가 필요합니다",
                "자동화된 추가 검증을 수행하세요",
                "사용자 신고 발생 시 우선 검토하세요"
            ],
            PolicyAction.REVIEW_HARD: [
                "수동 검토가 필요합니다",
                "전문가의 상세 분석을 권장합니다",
                "임시 노출 제한을 고려하세요"
            ],
            PolicyAction.BLOCK: [
                "즉시 차단이 필요합니다",
                "관련 계정의 추가 게시물을 모니터링하세요",
                "유사 패턴 탐지 룰을 강화하세요"
            ]
        }
        
        return recommendations.get(action, [])

