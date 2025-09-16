# -*- coding: utf-8 -*-
"""
의존성 주입

FastAPI를 위한 의존성 주입 함수들을 정의합니다.
"""

import logging
from functools import lru_cache
from typing import Generator

from .config import Settings, get_settings
from .logging_config import setup_logging as setup_advanced_logging, LoggerConfig

# 전역 로거 설정 인스턴스
_logger_config: LoggerConfig = None

def setup_logging(settings: Settings) -> LoggerConfig:
    """고급 로깅 설정 초기화"""
    global _logger_config

    logging_config = settings.get_logging_config()

    _logger_config = setup_advanced_logging(
        project_root=settings.project_root,
        log_level=logging_config["level"],
        rotation_type=logging_config["rotation_type"],
        json_format=logging_config["json_format"],
        max_bytes=logging_config["max_bytes"],
        backup_count=logging_config["backup_count"]
    )

    return _logger_config

@lru_cache()
def get_settings_dependency() -> Settings:
    """설정 의존성 (캐시됨)"""
    return get_settings()

def get_logger(name: str, **extra_fields) -> logging.Logger:
    """선택적 구조화 로깅을 지원하는 로거 팩토리"""
    if _logger_config and extra_fields:
        return _logger_config.get_structured_logger(name, **extra_fields)
    return logging.getLogger(name)