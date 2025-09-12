# -*- coding: utf-8 -*-
"""
위험점수 산출 시스템

ML 모델 확률과 룰 탐지 결과, 메타데이터를 결합하여 
종합 위험점수를 0~1 사이 값으로 정규화하여 계산합니다.
"""

import logging
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
from enum import Enum
import numpy as np

try:
    from .rule_engine import RuleResult, RuleType
except ImportError:
    # For standalone testing
    from rule_engine import RuleResult, RuleType

logger = logging.getLogger(__name__)

class RiskLevel(Enum):
    """위험 수준 정의"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

@dataclass
class RiskComponent:
    """위험점수 구성요소"""
    name: str
    score: float
    weight: float
    contribution: float
    details: Dict = None

@dataclass
class RiskAssessment:
    """종합 위험 평가 결과"""
    total_risk_score: float
    risk_level: RiskLevel
    components: List[RiskComponent]
    confidence: float
    explanation: str

class RiskEvaluator:
    """위험점수 평가기"""
    
    def __init__(self, config: Optional[Dict] = None):
        """위험평가기 초기화"""
        
        # 기본 가중치 설정
        default_weights = {
            "model_weight": 0.6,        # ML 모델 확률 가중치
            "rule_weight": 0.3,         # 룰 기반 탐지 가중치
            "account_weight": 0.1       # 계정 메타 가중치
        }
        
        # 위험 수준 임계값
        default_thresholds = {
            "critical": 0.85,   # >= 0.85
            "high": 0.70,       # 0.70 ~ 0.85
            "medium": 0.50,     # 0.50 ~ 0.70
            "low": 0.0          # < 0.50
        }
        
        if config:
            self.weights = config.get("weights", default_weights)
            self.thresholds = config.get("thresholds", default_thresholds)
        else:
            self.weights = default_weights
            self.thresholds = default_thresholds
            
        logger.info(f"Risk Evaluator initialized with weights: {self.weights}")
        logger.info(f"Risk thresholds: {self.thresholds}")
    
    def calculate_model_score(self, model_probs: Dict[str, float]) -> RiskComponent:
        """ML 모델 기반 위험점수 계산"""
        
        normal_prob = model_probs.get("normal", 0.0)
        ad_prob = model_probs.get("ad", 0.0)
        scam_prob = model_probs.get("scam", 0.0)
        
        # 이상 점수 = 이상 클래스 중 최대값
        anomaly_score = max(ad_prob, scam_prob)
        
        # 스캠이 광고보다 더 위험하므로 가중치 적용
        if scam_prob > ad_prob:
            model_score = scam_prob + (ad_prob * 0.3)  # 스캠 + 광고 보정
        else:
            model_score = ad_prob + (scam_prob * 0.7)  # 광고 + 스캠 보정
            
        # 0~1 범위로 정규화
        model_score = min(model_score, 1.0)
        
        component = RiskComponent(
            name="model_component",
            score=model_score,
            weight=self.weights["model_weight"],
            contribution=model_score * self.weights["model_weight"],
            details={
                "normal_prob": normal_prob,
                "ad_prob": ad_prob,
                "scam_prob": scam_prob,
                "anomaly_score": anomaly_score,
                "primary_class": "scam" if scam_prob > ad_prob else "ad"
            }
        )
        
        logger.debug(f"Model component score: {model_score:.3f}, contribution: {component.contribution:.3f}")
        return component
    
    def calculate_rule_score(self, rule_results: Dict[str, List[RuleResult]]) -> RiskComponent:
        """룰 기반 위험점수 계산"""
        
        all_rules = rule_results.get("all_rules", [])
        
        if not all_rules:
            component = RiskComponent(
                name="rule_component",
                score=0.0,
                weight=self.weights["rule_weight"],
                contribution=0.0,
                details={"rule_count": 0, "max_confidence": 0.0}
            )
            return component
        
        # 1. 최대 신뢰도 방식
        max_confidence = max(rule.confidence for rule in all_rules)
        
        # 2. 가중 평균 방식 (룰 타입별 가중치)
        type_weights = {
            RuleType.SCAM: 1.0,
            RuleType.AD: 0.7,
            RuleType.ACCOUNT_RISK: 0.5
        }
        
        weighted_scores = []
        for rule in all_rules:
            type_weight = type_weights.get(rule.rule_type, 0.5)
            weighted_score = rule.confidence * type_weight
            weighted_scores.append(weighted_score)
        
        weighted_avg = np.mean(weighted_scores) if weighted_scores else 0.0
        
        # 3. 룰 개수 보정 (많은 룰이 탐지될수록 위험도 증가)
        rule_count_factor = min(len(all_rules) / 10.0, 1.0)  # 최대 10개 룰 기준
        
        # 최종 룰 점수 = 가중평균 * 0.7 + 최대신뢰도 * 0.2 + 개수보정 * 0.1
        rule_score = (
            weighted_avg * 0.7 +
            max_confidence * 0.2 +
            rule_count_factor * 0.1
        )
        
        rule_score = min(rule_score, 1.0)  # 0~1 정규화
        
        # 룰 타입별 개수 집계
        type_counts = {}
        for rule in all_rules:
            rule_type = rule.rule_type.value
            type_counts[rule_type] = type_counts.get(rule_type, 0) + 1
        
        component = RiskComponent(
            name="rule_component",
            score=rule_score,
            weight=self.weights["rule_weight"],
            contribution=rule_score * self.weights["rule_weight"],
            details={
                "rule_count": len(all_rules),
                "max_confidence": max_confidence,
                "weighted_avg": weighted_avg,
                "rule_count_factor": rule_count_factor,
                "type_counts": type_counts,
                "rule_names": [rule.rule_name for rule in all_rules]
            }
        )
        
        logger.debug(f"Rule component score: {rule_score:.3f}, contribution: {component.contribution:.3f}")
        return component
    
    def calculate_account_score(self, account_age_days: int, post_count_30d: int) -> RiskComponent:
        """계정 메타데이터 기반 위험점수 계산"""
        
        # 1. 계정 연령 위험도 (신규 계정일수록 위험)
        if account_age_days < 7:
            age_risk = 1.0
        elif account_age_days < 14:
            age_risk = 0.8
        elif account_age_days < 30:
            age_risk = 0.6
        elif account_age_days < 90:
            age_risk = 0.3
        else:
            age_risk = 0.1
        
        # 2. 게시 빈도 위험도
        if post_count_30d > 50:
            post_risk = 1.0
        elif post_count_30d > 30:
            post_risk = 0.8
        elif post_count_30d > 20:
            post_risk = 0.6
        elif post_count_30d > 10:
            post_risk = 0.3
        else:
            post_risk = 0.1
        
        # 3. 일일 게시 비율 위험도
        daily_post_ratio = post_count_30d / max(account_age_days, 1)
        
        if daily_post_ratio > 2.0:
            ratio_risk = 1.0
        elif daily_post_ratio > 1.0:
            ratio_risk = 0.8
        elif daily_post_ratio > 0.5:
            ratio_risk = 0.6
        elif daily_post_ratio > 0.2:
            ratio_risk = 0.3
        else:
            ratio_risk = 0.1
        
        # 종합 계정 점수 = 가중평균
        account_score = (
            age_risk * 0.5 +
            post_risk * 0.3 +
            ratio_risk * 0.2
        )
        
        component = RiskComponent(
            name="account_component",
            score=account_score,
            weight=self.weights["account_weight"],
            contribution=account_score * self.weights["account_weight"],
            details={
                "account_age_days": account_age_days,
                "post_count_30d": post_count_30d,
                "daily_post_ratio": daily_post_ratio,
                "age_risk": age_risk,
                "post_risk": post_risk,
                "ratio_risk": ratio_risk
            }
        )
        
        logger.debug(f"Account component score: {account_score:.3f}, contribution: {component.contribution:.3f}")
        return component
    
    def calculate_total_risk_score(
        self,
        model_probs: Dict[str, float],
        rule_results: Dict[str, List[RuleResult]],
        account_age_days: int,
        post_count_30d: int
    ) -> RiskAssessment:
        """종합 위험점수 계산"""
        
        # 각 구성요소 점수 계산
        model_component = self.calculate_model_score(model_probs)
        rule_component = self.calculate_rule_score(rule_results)
        account_component = self.calculate_account_score(account_age_days, post_count_30d)
        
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
        
        logger.info(f"Total risk assessment - Score: {total_risk_score:.3f}, "
                   f"Level: {risk_level.value}, Confidence: {confidence:.3f}")
        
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
        explanations.append(f"총 위험점수: {total_score:.3f}")
        
        # 각 구성요소 기여도
        for comp in components:
            comp_name = {
                "model_component": "ML모델",
                "rule_component": "룰탐지", 
                "account_component": "계정분석"
            }.get(comp.name, comp.name)
            
            explanations.append(f"{comp_name}: {comp.contribution:.3f}")
        
        # 주요 탐지 룰
        all_rules = rule_results.get("all_rules", [])
        if all_rules:
            top_rules = sorted(all_rules, key=lambda x: x.confidence, reverse=True)[:3]
            rule_names = [rule.rule_name for rule in top_rules]
            explanations.append(f"주요 탐지룰: {', '.join(rule_names)}")
        
        return " | ".join(explanations)
    
    def get_risk_details(self, assessment: RiskAssessment) -> Dict:
        """위험 평가 상세 정보 반환"""
        
        details = {
            "total_risk_score": assessment.total_risk_score,
            "risk_level": assessment.risk_level.value,
            "confidence": assessment.confidence,
            "explanation": assessment.explanation,
            "components": {}
        }
        
        # 구성요소별 상세 정보
        for comp in assessment.components:
            details["components"][comp.name] = {
                "score": comp.score,
                "weight": comp.weight,
                "contribution": comp.contribution,
                "details": comp.details
            }
        
        return details

# 테스트 코드
if __name__ == "__main__":
    import sys
    import os
    sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..'))
    
    from src.services.rule_engine import RuleEngine
    
    # 로깅 설정
    logging.basicConfig(level=logging.DEBUG)
    
    # 테스트 케이스
    test_cases = [
        {
            "name": "고위험 스캠",
            "model_probs": {"normal": 0.05, "ad": 0.10, "scam": 0.85},
            "title": "아이폰 15 초특가",
            "description": "선입금 필요, 택배 발송, 오픈챗 링크로 연락...",
            "post_count_30d": 12,
            "account_age_days": 8
        },
        {
            "name": "중위험 광고", 
            "model_probs": {"normal": 0.20, "ad": 0.75, "scam": 0.05},
            "title": "[광고] 렌탈 서비스 할인 이벤트",
            "description": "9월 한정 최대 50% 할인! 지금 신청하세요.",
            "post_count_30d": 25,
            "account_age_days": 30
        },
        {
            "name": "저위험 정상",
            "model_probs": {"normal": 0.95, "ad": 0.03, "scam": 0.02},
            "title": "중고 자전거 대여 가능",
            "description": "시내 근처에서 하루 5000원에 대여 가능합니다.",
            "post_count_30d": 2,
            "account_age_days": 365
        }
    ]
    
    # 룰 엔진과 위험 평가기 초기화
    rule_engine = RuleEngine()
    risk_evaluator = RiskEvaluator()
    
    print("=" * 80)
    print("위험점수 평가기 테스트 결과")
    print("=" * 80)
    
    for i, case in enumerate(test_cases, 1):
        print(f"\n[테스트 케이스 {i}] {case['name']}")
        print(f"모델 확률: {case['model_probs']}")
        
        # 룰 탐지 수행
        rule_results = rule_engine.detect_all_rules(
            case["title"],
            case["description"],
            case["post_count_30d"],
            case["account_age_days"]
        )
        
        # 위험 평가 수행
        risk_assessment = risk_evaluator.calculate_total_risk_score(
            case["model_probs"],
            rule_results,
            case["account_age_days"],
            case["post_count_30d"]
        )
        
        # 결과 출력
        details = risk_evaluator.get_risk_details(risk_assessment)
        
        print(f"위험점수: {risk_assessment.total_risk_score:.4f}")
        print(f"위험수준: {risk_assessment.risk_level.value.upper()}")
        print(f"신뢰도: {risk_assessment.confidence:.4f}")
        print(f"설명: {risk_assessment.explanation}")
        
        print("\n구성요소 상세:")
        for comp_name, comp_data in details["components"].items():
            print(f"  {comp_name}: {comp_data['contribution']:.4f} "
                  f"(점수: {comp_data['score']:.3f} × 가중치: {comp_data['weight']})")
    
    print("\n" + "=" * 80)
    print("위험점수 평가기 테스트 완료!")