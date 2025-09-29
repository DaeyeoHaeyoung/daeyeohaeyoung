# -*- coding: utf-8 -*-
"""
로깅 유틸리티

로깅 관련 헬퍼 함수들을 제공합니다.
"""

import logging
import functools
import time
from typing import Any, Callable, Optional
from core.dependencies import get_logger


def log_execution_time(logger_name: Optional[str] = None):
    """
    함수 실행 시간을 로그로 기록하는 데코레이터

    Args:
        logger_name: 로거 이름 (미지정시 함수가 속한 모듈 사용)
    """
    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(*args, **kwargs) -> Any:
            nonlocal logger_name
            if logger_name is None:
                logger_name = func.__module__

            logger = get_logger(logger_name)
            start_time = time.time()

            try:
                result = func(*args, **kwargs)
                execution_time = time.time() - start_time
                logger.info(
                    f"{func.__name__} 실행 완료 (실행시간: {execution_time:.3f}초)",
                    extra={
                        'function': func.__name__,
                        'execution_time': execution_time,
                        'status': 'success'
                    }
                )
                return result
            except Exception as e:
                execution_time = time.time() - start_time
                logger.error(
                    f"{func.__name__} 실행 실패 (실행시간: {execution_time:.3f}초): {str(e)}",
                    extra={
                        'function': func.__name__,
                        'execution_time': execution_time,
                        'status': 'error',
                        'error': str(e)
                    },
                    exc_info=True
                )
                raise

        return wrapper
    return decorator


def log_api_request(logger_name: str = "api"):
    """
    API 요청/응답을 로그로 기록하는 데코레이터

    Args:
        logger_name: 로거 이름
    """
    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        async def async_wrapper(*args, **kwargs) -> Any:
            logger = get_logger(logger_name)
            start_time = time.time()

            # 요청 정보 추출 (FastAPI Request 객체 찾기)
            request = None
            for arg in args:
                if hasattr(arg, 'method') and hasattr(arg, 'url'):
                    request = arg
                    break

            request_info = {}
            if request:
                request_info = {
                    'method': request.method,
                    'url': str(request.url),
                    'client_ip': getattr(request.client, 'host', 'unknown') if hasattr(request, 'client') else 'unknown'
                }

            logger.info(
                f"API 요청 시작: {func.__name__}",
                extra={
                    'function': func.__name__,
                    'request_info': request_info,
                    'status': 'started'
                }
            )

            try:
                result = await func(*args, **kwargs)
                execution_time = time.time() - start_time
                logger.info(
                    f"API 요청 완료: {func.__name__} (실행시간: {execution_time:.3f}초)",
                    extra={
                        'function': func.__name__,
                        'request_info': request_info,
                        'execution_time': execution_time,
                        'status': 'success'
                    }
                )
                return result
            except Exception as e:
                execution_time = time.time() - start_time
                logger.error(
                    f"API 요청 실패: {func.__name__} (실행시간: {execution_time:.3f}초): {str(e)}",
                    extra={
                        'function': func.__name__,
                        'request_info': request_info,
                        'execution_time': execution_time,
                        'status': 'error',
                        'error': str(e)
                    },
                    exc_info=True
                )
                raise

        @functools.wraps(func)
        def sync_wrapper(*args, **kwargs) -> Any:
            logger = get_logger(logger_name)
            start_time = time.time()

            logger.info(
                f"함수 호출 시작: {func.__name__}",
                extra={
                    'function': func.__name__,
                    'status': 'started'
                }
            )

            try:
                result = func(*args, **kwargs)
                execution_time = time.time() - start_time
                logger.info(
                    f"함수 호출 완료: {func.__name__} (실행시간: {execution_time:.3f}초)",
                    extra={
                        'function': func.__name__,
                        'execution_time': execution_time,
                        'status': 'success'
                    }
                )
                return result
            except Exception as e:
                execution_time = time.time() - start_time
                logger.error(
                    f"함수 호출 실패: {func.__name__} (실행시간: {execution_time:.3f}초): {str(e)}",
                    extra={
                        'function': func.__name__,
                        'execution_time': execution_time,
                        'status': 'error',
                        'error': str(e)
                    },
                    exc_info=True
                )
                raise

        # 비동기 함수인지 확인
        if asyncio.iscoroutinefunction(func):
            return async_wrapper
        else:
            return sync_wrapper

    return decorator


def get_service_logger(service_name: str, **extra_fields):
    """
    서비스별 구조화된 로거 반환

    Args:
        service_name: 서비스 이름
        **extra_fields: 추가 로그 필드

    Returns:
        설정된 로거 인스턴스
    """
    logger_name = f"service.{service_name}"
    extra_fields.update({'service': service_name})
    return get_logger(logger_name, **extra_fields)


def log_model_prediction(model_name: str, input_size: int, prediction_time: float, confidence: float = None):
    """
    모델 예측 결과를 로그로 기록

    Args:
        model_name: 모델 이름
        input_size: 입력 데이터 크기
        prediction_time: 예측 시간
        confidence: 신뢰도 (선택사항)
    """
    logger = get_logger("model.prediction")

    log_data = {
        'model': model_name,
        'input_size': input_size,
        'prediction_time': prediction_time
    }

    if confidence is not None:
        log_data['confidence'] = confidence

    logger.info(
        f"모델 예측 완료: {model_name} (입력크기: {input_size}, 시간: {prediction_time:.3f}초)",
        extra=log_data
    )


def log_risk_assessment(user_id: str, risk_score: float, risk_level: str, factors: dict):
    """
    위험도 평가 결과를 로그로 기록

    Args:
        user_id: 사용자 ID
        risk_score: 위험 점수
        risk_level: 위험 레벨
        factors: 위험 요소들
    """
    logger = get_logger("risk.assessment")

    logger.info(
        f"위험도 평가 완료 - 사용자: {user_id}, 점수: {risk_score:.3f}, 레벨: {risk_level}",
        extra={
            'user_id': user_id,
            'risk_score': risk_score,
            'risk_level': risk_level,
            'factors': factors
        }
    )


def log_policy_decision(user_id: str, action: str, risk_score: float, reasoning: str):
    """
    정책 결정 결과를 로그로 기록

    Args:
        user_id: 사용자 ID
        action: 결정된 액션
        risk_score: 위험 점수
        reasoning: 결정 근거
    """
    logger = get_logger("policy.decision")

    logger.info(
        f"정책 결정 완료 - 사용자: {user_id}, 액션: {action}, 근거: {reasoning}",
        extra={
            'user_id': user_id,
            'action': action,
            'risk_score': risk_score,
            'reasoning': reasoning
        }
    )


# asyncio import (선택적)
try:
    import asyncio
except ImportError:
    asyncio = None