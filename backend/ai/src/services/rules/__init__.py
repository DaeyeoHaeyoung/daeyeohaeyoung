# -*- coding: utf-8 -*-
"""
룰 기반 탐지 모듈

텍스트 패턴과 계정 메타데이터를 분석하여 스캠, 광고, 계정 위험을 탐지합니다.
"""

from .rule_engine import RuleEngine, RuleResult, RuleType

__all__ = [
    "RuleEngine",
    "RuleResult",
    "RuleType"
]