# -*- coding: utf-8 -*-
"""
Dependency Injection

Defines dependency injection functions for FastAPI.
"""

import logging
from functools import lru_cache
from typing import Generator

from .config import Settings, get_settings

def setup_logging(settings: Settings) -> None:
    """Setup logging configuration"""
    logging.basicConfig(
        level=getattr(logging, settings.log_level.upper()),
        format=settings.log_format,
        datefmt="%Y-%m-%d %H:%M:%S"
    )

@lru_cache()
def get_settings_dependency() -> Settings:
    """Settings dependency (cached)"""
    return get_settings()

def get_logger(name: str) -> logging.Logger:
    """Logger factory"""
    return logging.getLogger(name)