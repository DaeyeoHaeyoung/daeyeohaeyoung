# -*- coding: utf-8 -*-
"""
이상탐지 API

이상탐지 서비스를 위한 REST API 엔드포인트입니다.
"""

from fastapi import APIRouter, HTTPException, Depends
import logging
from typing import Dict, Any

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from core.dependencies import get_settings_dependency, get_logger
from core.config import Settings
from .schemas import AnomalyRequest, AnomalyResponse, ErrorResponse
from services.detection.anomaly_detector import get_anomaly_detector

router = APIRouter()
logger = get_logger(__name__)

@router.post("/detect", response_model=AnomalyResponse)
async def detect_anomaly(
    request: AnomalyRequest,
    settings: Settings = Depends(get_settings_dependency)
) -> AnomalyResponse:
    """
    사용자 생성 콘텐츠의 이상 여부를 탐지합니다
    
    ML 모델, 룰 기반 탐지, 위험 평가, 정책 결정 시스템을 사용하여
    제공된 콘텐츠를 분석합니다.
    
    Args:
        request: 제목, 설명, 사용자 메타데이터를 포함한 이상탐지 요청
        
    Returns:
        AnomalyResponse: 위험점수와 권장 액션을 포함한 탐지 결과
        
    Raises:
        HTTPException: 탐지 실패 또는 서비스 이용 불가 시 발생
    """
    try:
        # 이상탐지기 인스턴스 가져오기
        detector = get_anomaly_detector()
        
        # 이상탐지 수행
        result = detector.predict(request)
        
        logger.info(
            f"이상탐지 완료: {result.label.value} "
            f"(위험점수: {result.risk_score:.3f}, 액션: {result.action_suggestion.value})"
        )
        
        return result
        
    except FileNotFoundError as e:
        logger.error(f"모델 파일을 찾을 수 없음: {str(e)}")
        raise HTTPException(
            status_code=503,
            detail="서비스 이용 불가: ML 모델이 로드되지 않음"
        )
        
    except RuntimeError as e:
        logger.error(f"탐지 중 런타임 오류: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="이상탐지 중 내부 오류 발생"
        )
        
    except Exception as e:
        logger.error(f"예상치 못한 오류: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="예상치 못한 오류가 발생했습니다"
        )

