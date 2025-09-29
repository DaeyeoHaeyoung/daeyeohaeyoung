# -*- coding: utf-8 -*-
"""
PyTest Configuration

Test configuration and fixtures for the anomaly detection service.
"""

import pytest
import sys
import os
from pathlib import Path

# Add src to Python path
src_path = Path(__file__).parent.parent / "src"
sys.path.insert(0, str(src_path))

@pytest.fixture
def sample_requests():
    """Sample test requests for anomaly detection"""
    from src.schemas import AnomalyRequest
    
    return [
        {
            "name": "High-risk scam",
            "request": AnomalyRequest(
                title="아이폰 15 초특가 선입금 필수",
                description="선입금 후 택배 발송합니다. 오픈챗으로 연락주세요. 외부링크: bit.ly/example",
                owner_post_count_30d=30,
                owner_account_age_days=5
            )
        },
        {
            "name": "Medium-risk ad",
            "request": AnomalyRequest(
                title="[광고] 렌탈 서비스 할인 이벤트",
                description="9월 한정 최대 50% 할인 이벤트!!! 지금 바로 신청하세요!!!",
                owner_post_count_30d=15,
                owner_account_age_days=45
            )
        },
        {
            "name": "Low-risk normal",
            "request": AnomalyRequest(
                title="중고 자전거 대여",
                description="시내 근처에서 하루 5000원에 자전거 대여 가능합니다. 안전장비 포함.",
                owner_post_count_30d=3,
                owner_account_age_days=200
            )
        }
    ]

@pytest.fixture
def detector():
    """Anomaly detector instance for testing"""
    from src.services.anomaly_detector import AnomalyDetector
    return AnomalyDetector()