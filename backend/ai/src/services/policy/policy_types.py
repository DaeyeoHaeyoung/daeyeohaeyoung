# -*- coding: utf-8 -*-
"""
정책 관련 데이터 타입과 상수 정의

정책 액션, 결정 결과, 임계값 등의 기본 타입을 정의합니다.
"""

from typing import Dict, List
from dataclasses import dataclass
from enum import Enum

class PolicyAction(Enum):
    """정책 액션 타입"""
    ALLOW = "ALLOW"
    REVIEW_LIGHT = "REVIEW_LIGHT" 
    REVIEW_HARD = "REVIEW_HARD"
    BLOCK = "BLOCK"

@dataclass
class PolicyDecision:
    """정책 결정 결과"""
    action: PolicyAction
    confidence: float
    reason: str
    details: Dict
    risk_factors: List[str]

class PolicyThresholds:
    """정책 임계값 상수"""
    
    # 기본 위험점수 임계값
    DEFAULT_THRESHOLDS = {
        "BLOCK": 0.85,           # risk_score >= 0.85
        "REVIEW_HARD": 0.70,     # 0.70 <= risk_score < 0.85
        "REVIEW_LIGHT": 0.50,    # 0.50 <= risk_score < 0.70
        "ALLOW": 0.0             # risk_score < 0.50
    }
    
    # 스캠 패턴별 강화 정책
    DEFAULT_SCAM_RULES = {
        "PREPAYMENT": {"action_boost": "REVIEW_HARD", "confidence_boost": 0.2},
        "EXTERNAL_LINK": {"action_boost": "REVIEW_HARD", "confidence_boost": 0.15},
        "OPENCHAT_LINK": {"action_boost": "REVIEW_HARD", "confidence_boost": 0.15},
        "DELIVERY_SCAM": {"action_boost": "REVIEW_LIGHT", "confidence_boost": 0.1},
        "CONTACT_INFO": {"action_boost": "REVIEW_LIGHT", "confidence_boost": 0.1}
    }
    
    # 계정 위험 강화 정책
    DEFAULT_ACCOUNT_RULES = {
        "VERY_NEW_ACCOUNT": {"threshold_reduction": 0.1},
        "HIGH_POST_FREQUENCY": {"threshold_reduction": 0.05},
        "SPAM_PATTERN": {"threshold_reduction": 0.15}
    }