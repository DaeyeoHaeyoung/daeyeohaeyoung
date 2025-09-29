# -*- coding: utf-8 -*-
"""
위험점수 메인 평가기

개별 계산기들을 통합하여 종합 위험점수를 산출합니다.
"""

from typing import Dict, List, Optional
from src.core.dependencies import get_logger

try:
    from src.services.risk.risk_types import RiskLevel, RiskComponent, RiskAssessment, RiskThresholds
    from src.services.risk.risk_calculators import ModelRiskCalculator, RuleRiskCalculator, AccountRiskCalculator
    from src.services.rules.rule_engine import RuleResult
except ImportError:
    # 스탠드얼론 테스트용
    from risk_types import RiskLevel, RiskComponent, RiskAssessment, RiskThresholds
    from risk_calculators import ModelRiskCalculator, RuleRiskCalculator, AccountRiskCalculator
    from rule_engine import RuleResult

logger = get_logger(__name__)

class RiskEvaluator:
    """메인 위험점수 평가기"""
    
    def __init__(self, config: Optional[Dict] = None):
        """위험평가기 초기화"""
        
        # 기본 설정 로드
        if config:
            weights = config.get("weights", RiskThresholds.DEFAULT_WEIGHTS)
            self.thresholds = config.get("thresholds", RiskThresholds.DEFAULT_THRESHOLDS)
        else:
            weights = RiskThresholds.DEFAULT_WEIGHTS
            self.thresholds = RiskThresholds.DEFAULT_THRESHOLDS
        
        # 개별 계산기 초기화
        self.model_calculator = ModelRiskCalculator(weights["model_weight"])
        self.rule_calculator = RuleRiskCalculator(weights["rule_weight"])
        self.account_calculator = AccountRiskCalculator(weights["account_weight"])
        
        logger.info(f"위험 평가기 초기화 완료 - 가중치: {weights}")
        logger.info(f"위험 임계값: {self.thresholds}")
    
    def calculate_total_risk_score(
        self,
        model_probs: Dict[str, float],
        rule_results: Dict[str, List[RuleResult]],
        account_age_days: int,
        post_count_30d: int
    ) -> RiskAssessment:
        """종합 위험점수 계산"""
        
        # 각 구성요소 점수 계산
        model_component = self.model_calculator.calculate(model_probs)
        rule_component = self.rule_calculator.calculate(rule_results)
        account_component = self.account_calculator.calculate(account_age_days, post_count_30d)
        
        components = [model_component, rule_component, account_component]
        
        # 총 위험점수 = 각 구성요소의 기여도 합계
        total_risk_score = sum(comp.contribution for comp in components)
        
        # 위험 수준 결정
        risk_level = self.determine_risk_level(total_risk_score)
        
        # 신뢰도 계산 (모델 신뢰도와 룰 탐지 개수 기반)
        model_max_prob = max(model_probs.values()) if model_probs else 0.0
        rule_count = len(rule_results.get("all_rules", []))
        
        confidence = (
            model_max_prob * 0.7 +
            min(rule_count / 5.0, 1.0) * 0.3  # 룰 5개 이상이면 최대 신뢰도
        )
        
        # 설명 생성
        explanation = self.generate_explanation(total_risk_score, components, rule_results)
        
        assessment = RiskAssessment(
            total_risk_score=total_risk_score,
            risk_level=risk_level,
            components=components,
            confidence=confidence,
            explanation=explanation
        )
        
        logger.info(f"종합 위험 평가 완료 - 점수: {total_risk_score:.3f}, "
                   f"수준: {risk_level.value}, 신뢰도: {confidence:.3f}")
        
        return assessment
    
    def determine_risk_level(self, risk_score: float) -> RiskLevel:
        """위험점수를 기반으로 위험 수준 결정"""
        
        if risk_score >= self.thresholds["critical"]:
            return RiskLevel.CRITICAL
        elif risk_score >= self.thresholds["high"]:
            return RiskLevel.HIGH
        elif risk_score >= self.thresholds["medium"]:
            return RiskLevel.MEDIUM
        else:
            return RiskLevel.LOW
    
    def generate_explanation(
        self,
        total_score: float,
        components: List[RiskComponent],
        rule_results: Dict[str, List[RuleResult]]
    ) -> str:
        """위험점수 산출 근거 설명 생성"""
        
        explanations = []
        
        # 총점 설명
        explanations.append(f"종합 위험점수: {total_score:.3f}")
        
        # 주요 구성요소 (기여도 순)
        sorted_components = sorted(components, key=lambda x: x.contribution, reverse=True)
        for comp in sorted_components:
            if comp.contribution > 0.05:  # 기여도 5% 이상만
                comp_name = {
                    "model_component": "ML모델",
                    "rule_component": "룰탐지", 
                    "account_component": "계정분석"
                }.get(comp.name, comp.name)
                explanations.append(f"{comp_name}: {comp.contribution:.3f}")
        
        # 탐지된 룰 (상위 3개)
        all_rules = rule_results.get("all_rules", [])
        if all_rules:
            top_rules = sorted(all_rules, key=lambda x: x.confidence, reverse=True)[:3]
            rule_names = [rule.rule_name for rule in top_rules]
            explanations.append(f"탐지룰: {', '.join(rule_names)}")
        
        return " | ".join(explanations)
    
    def get_component_details(self, assessment: RiskAssessment) -> Dict:
        """위험 평가 구성요소 상세 정보 반환"""
        
        details = {
            "total_score": assessment.total_risk_score,
            "risk_level": assessment.risk_level.value,
            "confidence": assessment.confidence,
            "components": {}
        }
        
        for comp in assessment.components:
            details["components"][comp.name] = {
                "score": comp.score,
                "weight": comp.weight,
                "contribution": comp.contribution,
                "details": comp.details
            }
        
        return details