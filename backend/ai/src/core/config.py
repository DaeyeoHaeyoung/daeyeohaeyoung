# -*- coding: utf-8 -*-
"""
중앙 설정 관리

모든 애플리케이션 설정을 중앙에서 관리합니다.
"""

import os
from typing import Dict, Any, Optional
from pathlib import Path

class Settings:
    """애플리케이션 설정"""

    def __init__(self):
        # 프로젝트 루트 경로
        self.project_root = str(Path(__file__).parent.parent.parent)

        # 모델 설정
        self.model_path = "data/models/best_model.pt"
        self.tokenizer_name = "monologg/koelectra-small-v3-discriminator"
        self.max_length = 512

        # 디바이스 설정
        self.device = "auto"  # auto, cpu, cuda

        # 위험도 평가 설정
        self.risk_weights = {
            "model_weight": 0.6,
            "rule_weight": 0.3,
            "account_weight": 0.1
        }

        self.risk_thresholds = {
            "critical": 0.85,
            "high": 0.70,
            "medium": 0.50,
            "low": 0.0
        }

        # 정책 설정
        self.policy_thresholds = {
            "BLOCK": 0.85,
            "REVIEW_HARD": 0.70,
            "REVIEW_LIGHT": 0.50,
            "ALLOW": 0.0
        }

        # API 설정
        self.api_title = "Anomaly Detection API"
        self.api_version = "1.0.0"
        self.api_description = "AI-powered anomaly detection service"

        # 로깅 설정
        self.log_level = "INFO"
        self.log_format = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
        self.log_rotation_type = "daily"  # "size" 또는 "daily"
        self.log_max_bytes = 10 * 1024 * 1024  # 10MB
        self.log_backup_count = 30  # 보관할 파일 수
        self.log_json_format = False
    
    def get_absolute_model_path(self) -> str:
        """모델 파일의 절대 경로 반환"""
        if os.path.isabs(self.model_path):
            return self.model_path
        return os.path.join(self.project_root, self.model_path)

    def get_risk_config(self) -> Dict[str, Any]:
        """위험도 평가 설정 반환"""
        return {
            "weights": self.risk_weights,
            "thresholds": self.risk_thresholds
        }

    def get_policy_config(self) -> Dict[str, Any]:
        """정책 설정 반환"""
        return {
            "thresholds": self.policy_thresholds
        }

    def get_logging_config(self) -> Dict[str, Any]:
        """로깅 설정 반환"""
        return {
            "level": self.log_level,
            "rotation_type": self.log_rotation_type,
            "max_bytes": self.log_max_bytes,
            "backup_count": self.log_backup_count,
            "json_format": self.log_json_format
        }


# 전역 설정 인스턴스
settings = Settings()


def get_settings() -> Settings:
    """설정 인스턴스 반환"""
    return settings