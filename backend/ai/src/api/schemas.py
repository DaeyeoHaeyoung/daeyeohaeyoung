# -*- coding: utf-8 -*-
"""
이상탐지 서비스 데이터 스키마

요청/응답 데이터 구조를 정의합니다.
"""

from typing import Dict, List, Optional
from pydantic import BaseModel, Field
from enum import Enum

class AnomalyLabel(str, Enum):
    """이상탐지 레이블"""
    NORMAL = "normal"
    AD = "ad" 
    SCAM = "scam"

class PolicyAction(str, Enum):
    """정책 액션"""
    ALLOW = "ALLOW"
    REVIEW_LIGHT = "REVIEW_LIGHT"
    REVIEW_HARD = "REVIEW_HARD"
    BLOCK = "BLOCK"

class RiskLevel(str, Enum):
    """위험 수준"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class AnomalyRequest(BaseModel):
    """이상탐지 요청 스키마"""
    title: str = Field(..., max_length=200, description="게시글 제목")
    description: str = Field(..., max_length=2000, description="게시글 내용")
    owner_post_count_30d: int = Field(..., ge=0, description="최근 30일 게시글 수")
    owner_account_age_days: int = Field(..., ge=0, description="계정 생성 후 경과일")
    
    class Config:
        json_schema_extra = {
            "example": {
                "title": "아이폰 15 초특가",
                "description": "선입금시 택배 발송, 카톡 openchat 링크...",
                "owner_post_count_30d": 12,
                "owner_account_age_days": 8
            }
        }

class RiskComponent(BaseModel):
    """위험점수 구성요소"""
    name: str = Field(description="구성요소 이름")
    score: float = Field(description="구성요소 점수 (0~1)")
    weight: float = Field(description="가중치")
    contribution: float = Field(description="총 점수에 기여하는 값")
    details: Optional[Dict] = Field(default=None, description="상세 정보")

class ReasonDetail(BaseModel):
    """탐지 근거 상세"""
    rule_hits: List[str] = Field(description="탐지된 룰 키워드")
    owner_meta: Dict[str, int] = Field(description="계정 메타 정보")
    model_confidence: float = Field(description="모델 신뢰도")
    risk_components: Dict[str, float] = Field(description="위험점수 구성요소")
    risk_factors: List[str] = Field(description="주요 위험 요소")

class AnomalyResponse(BaseModel):
    """이상탐지 응답 스키마"""
    label: AnomalyLabel = Field(description="최종 분류 결과")
    scores: Dict[str, float] = Field(description="클래스별 확률값")
    risk_score: float = Field(description="종합 위험점수 (0~1)")
    risk_level: RiskLevel = Field(description="위험 수준")
    action_suggestion: PolicyAction = Field(description="운영 액션 제안")
    confidence: float = Field(description="정책 결정 신뢰도")
    reasons: ReasonDetail = Field(description="탐지 근거")
    processing_time_ms: float = Field(description="처리 시간(밀리초)")
    
    class Config:
        json_schema_extra = {
            "example": {
                "label": "scam",
                "scores": {
                    "normal": 0.05,
                    "ad": 0.10,
                    "scam": 0.85
                },
                "risk_score": 0.88,
                "risk_level": "high",
                "action_suggestion": "REVIEW_HARD",
                "confidence": 0.895,
                "reasons": {
                    "rule_hits": ["HOT_DEAL", "PREPAYMENT", "OPENCHAT_LINK"],
                    "owner_meta": {
                        "account_age_days": 8,
                        "post_count_30d": 12
                    },
                    "model_confidence": 0.85,
                    "risk_components": {
                        "model_contrib": 0.51,
                        "rule_contrib": 0.27,
                        "account_contrib": 0.10
                    },
                    "risk_factors": [
                        "위험수준: HIGH",
                        "룰탐지: PREPAYMENT (0.90)",
                        "ML모델: 0.528"
                    ]
                },
                "processing_time_ms": 45.2
            }
        }

class HealthResponse(BaseModel):
    """헬스체크 응답"""
    status: str = Field(description="서비스 상태")
    model_loaded: bool = Field(description="모델 로드 상태")
    components: Dict[str, bool] = Field(description="구성요소 상태")
    uptime_seconds: float = Field(description="서비스 가동 시간")

class ErrorResponse(BaseModel):
    """에러 응답"""
    error: str = Field(description="에러 타입")
    message: str = Field(description="에러 메시지")
    details: Optional[Dict] = Field(default=None, description="상세 정보")