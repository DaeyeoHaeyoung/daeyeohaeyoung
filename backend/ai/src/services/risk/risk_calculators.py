# -*- coding: utf-8 -*-
"""
위험점수 개별 계산기 모듈

ML 모델, 룰 엔진, 계정 메타데이터 각각의 위험점수를 계산합니다.
"""

import numpy as np
from typing import Dict, List
from src.core.dependencies import get_logger

try:
    from src.services.risk.risk_types import RiskComponent, RiskThresholds
    from src.services.rules.rule_engine import RuleResult, RuleType
except ImportError:
    from risk_types import RiskComponent, RiskThresholds
    from rule_engine import RuleResult, RuleType

logger = get_logger(__name__)

class ModelRiskCalculator:
    """ML 모델 기반 위험점수 계산기"""
    
    def __init__(self, model_weight: float = 0.6):
        """ML 모델 위험점수 계산기 초기화"""
        self.model_weight = model_weight
    
    def calculate(self, model_probs: Dict[str, float]) -> RiskComponent:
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
            weight=self.model_weight,
            contribution=model_score * self.model_weight,
            details={
                "normal_prob": normal_prob,
                "ad_prob": ad_prob,
                "scam_prob": scam_prob,
                "anomaly_score": anomaly_score,
                "primary_class": "scam" if scam_prob > ad_prob else "ad"
            }
        )
        
        logger.debug(f"모델 구성요소 점수: {model_score:.3f}, 기여도: {component.contribution:.3f}")
        return component

class RuleRiskCalculator:
    """룰 기반 위험점수 계산기"""
    
    def __init__(self, rule_weight: float = 0.3):
        """룰 기반 위험점수 계산기 초기화"""
        self.rule_weight = rule_weight
        self.type_weights = RiskThresholds.RULE_TYPE_WEIGHTS
    
    def calculate(self, rule_results: Dict[str, List[RuleResult]]) -> RiskComponent:
        """룰 기반 위험점수 계산"""
        
        all_rules = rule_results.get("all_rules", [])
        
        if not all_rules:
            return RiskComponent(
                name="rule_component",
                score=0.0,
                weight=self.rule_weight,
                contribution=0.0,
                details={"rule_count": 0, "max_confidence": 0.0}
            )
        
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
            weight=self.rule_weight,
            contribution=rule_score * self.rule_weight,
            details={
                "rule_count": len(all_rules),
                "max_confidence": max_confidence,
                "weighted_avg": weighted_avg,
                "rule_count_factor": rule_count_factor,
                "type_counts": type_counts,
                "rule_names": [rule.rule_name for rule in all_rules]
            }
        )
        
        logger.debug(f"룰 구성요소 점수: {rule_score:.3f}, 기여도: {component.contribution:.3f}")
        return component

class AccountRiskCalculator:
    """계정 메타데이터 기반 위험점수 계산기"""
    
    def __init__(self, account_weight: float = 0.1):
        """계정 위험점수 계산기 초기화"""
        self.account_weight = account_weight
    
    def calculate(self, account_age_days: int, post_count_30d: int) -> RiskComponent:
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
        if post_count_30d > 100:  # 하루 3개 이상
            frequency_risk = 1.0
        elif post_count_30d > 60:  # 하루 2개 이상
            frequency_risk = 0.8
        elif post_count_30d > 30:  # 하루 1개 이상
            frequency_risk = 0.6
        elif post_count_30d > 15:  # 이틀에 1개 이상
            frequency_risk = 0.3
        else:
            frequency_risk = 0.1
        
        # 3. 조합 위험도 (신규계정 + 고빈도 게시는 매우 위험)
        if account_age_days < 14 and post_count_30d > 30:
            combo_risk = 0.8  # 추가 위험도
        elif account_age_days < 7 and post_count_30d > 15:
            combo_risk = 0.6
        else:
            combo_risk = 0.0
        
        # 최종 계정 점수 = 나이위험*0.5 + 빈도위험*0.3 + 조합위험*0.2
        account_score = (
            age_risk * 0.5 +
            frequency_risk * 0.3 +
            combo_risk * 0.2
        )
        
        account_score = min(account_score, 1.0)  # 0~1 정규화
        
        component = RiskComponent(
            name="account_component",
            score=account_score,
            weight=self.account_weight,
            contribution=account_score * self.account_weight,
            details={
                "account_age_days": account_age_days,
                "post_count_30d": post_count_30d,
                "age_risk": age_risk,
                "frequency_risk": frequency_risk,
                "combo_risk": combo_risk,
                "risk_category": self._get_account_risk_category(account_age_days, post_count_30d)
            }
        )
        
        logger.debug(f"계정 구성요소 점수: {account_score:.3f}, 기여도: {component.contribution:.3f}")
        return component
    
    def _get_account_risk_category(self, account_age_days: int, post_count_30d: int) -> str:
        """계정 위험 카테고리 분류"""
        
        if account_age_days < 7 and post_count_30d > 30:
            return "매우_위험_신규계정"
        elif account_age_days < 14 and post_count_30d > 60:
            return "고위험_스팸계정"
        elif account_age_days < 7:
            return "신규계정"
        elif post_count_30d > 100:
            return "고빈도_게시계정"
        elif account_age_days > 365:
            return "기존_안정계정"
        else:
            return "일반계정"