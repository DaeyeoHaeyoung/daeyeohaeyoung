# -*- coding: utf-8 -*-
"""
위험 평가 관련 데이터 타입과 상수 정의

위험 수준, 평가 결과, 구성요소 등의 기본 타입을 정의합니다.
"""

from typing import Dict, List
from dataclasses import dataclass
from enum import Enum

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

class RiskThresholds:
    """위험 평가 임계값과 가중치 상수"""
    
    # 기본 가중치 설정
    DEFAULT_WEIGHTS = {
        "model_weight": 0.6,        # ML 모델 확률 가중치
        "rule_weight": 0.3,         # 룰 기반 탐지 가중치
        "account_weight": 0.1       # 계정 메타 가중치
    }
    
    # 위험 수준 임계값
    DEFAULT_THRESHOLDS = {
        "critical": 0.85,   # >= 0.85
        "high": 0.70,       # 0.70 ~ 0.85
        "medium": 0.50,     # 0.50 ~ 0.70
        "low": 0.0          # < 0.50
    }
    
    # 룰 타입별 가중치
    RULE_TYPE_WEIGHTS = {
        "SCAM": 1.0,            # 스캠 룰은 최고 가중치
        "AD": 0.6,              # 광고 룰은 중간 가중치
        "ACCOUNT_RISK": 0.8     # 계정 위험 룰은 높은 가중치
    }