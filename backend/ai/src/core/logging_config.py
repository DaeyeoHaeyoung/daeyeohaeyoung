# -*- coding: utf-8 -*-
"""
고급 로깅 설정

순환 기능과 적절한 포맷을 갖춘 구조화된 로깅을 제공합니다.
"""

import os
import logging
import logging.handlers
from pathlib import Path
from typing import Dict, Any, Optional
import json
from datetime import datetime
from enum import Enum


class LogRotationType(Enum):
    """로그 순환 방식"""
    SIZE = "size"
    DAILY = "daily"


class LogLevel(Enum):
    """로그 레벨"""
    DEBUG = "DEBUG"
    INFO = "INFO"
    WARNING = "WARNING"
    ERROR = "ERROR"


class JsonFormatter(logging.Formatter):
    """구조화된 JSON 로깅을 위한 포매터"""

    def format(self, record: logging.LogRecord) -> str:
        """로그 레코드를 JSON 형식으로 변환"""
        log_data = {
            'timestamp': datetime.fromtimestamp(record.created).isoformat(),
            'level': record.levelname,
            'logger': record.name,
            'message': record.getMessage(),
            'module': record.module,
            'function': record.funcName,
            'line': record.lineno
        }

        # 예외 정보가 있으면 추가
        if record.exc_info:
            log_data['exception'] = self.formatException(record.exc_info)

        # 추가 필드가 있으면 병합
        if hasattr(record, 'extra'):
            log_data.update(record.extra)

        return json.dumps(log_data, ensure_ascii=False)


class LoggerConfig:
    """고급 로거 설정 클래스"""

    # 기본 포맷 상수
    DEFAULT_FILE_FORMAT = '%(asctime)s | %(levelname)-8s | %(name)-20s | %(funcName)-15s:%(lineno)-4d | %(message)s'
    DEFAULT_CONSOLE_FORMAT = '%(asctime)s | %(levelname)-8s | %(name)-15s | %(message)s'
    DEFAULT_DATE_FORMAT = '%Y-%m-%d %H:%M:%S'
    CONSOLE_DATE_FORMAT = '%H:%M:%S'

    # 애플리케이션 로거 목록
    APP_LOGGERS = [
        'src.api',
        'src.services',
        'src.models',
        'src.core'
    ]

    # 노이즈가 많은 써드파티 로거 목록
    NOISY_LOGGERS = [
        'urllib3.connectionpool',
        'requests.packages.urllib3',
        'transformers',
        'torch',
        'httpx',
        'asyncio'
    ]

    def __init__(self, project_root: str):
        """
        로거 설정 초기화

        Args:
            project_root: 프로젝트 루트 디렉토리 경로
        """
        self.project_root = project_root
        self.logs_dir = os.path.join(project_root, 'logs')
        self._ensure_logs_directory()

    def _ensure_logs_directory(self) -> None:
        """로그 디렉토리가 존재하는지 확인하고 없으면 생성"""
        Path(self.logs_dir).mkdir(parents=True, exist_ok=True)

    def _create_formatter(self, json_format: bool = False) -> logging.Formatter:
        """포매터 생성"""
        if json_format:
            return JsonFormatter()
        else:
            return logging.Formatter(
                self.DEFAULT_FILE_FORMAT,
                datefmt=self.DEFAULT_DATE_FORMAT
            )

    def _create_console_formatter(self) -> logging.Formatter:
        """콘솔용 포매터 생성"""
        return logging.Formatter(
            self.DEFAULT_CONSOLE_FORMAT,
            datefmt=self.CONSOLE_DATE_FORMAT
        )

    def _clear_existing_handlers(self) -> None:
        """기존 핸들러 모두 제거"""
        root_logger = logging.getLogger()
        for handler in root_logger.handlers[:]:
            root_logger.removeHandler(handler)

    def _setup_console_handler(self, log_level: str) -> logging.StreamHandler:
        """콘솔 핸들러 설정"""
        console_handler = logging.StreamHandler()
        console_handler.setLevel(getattr(logging, log_level.upper()))
        console_handler.setFormatter(self._create_console_formatter())
        return console_handler

    def _setup_file_handler(self,
                           filename: str,
                           level: int,
                           formatter: logging.Formatter,
                           max_bytes: int,
                           backup_count: int) -> logging.handlers.RotatingFileHandler:
        """크기 기반 파일 핸들러 설정"""
        log_path = os.path.join(self.logs_dir, filename)
        handler = logging.handlers.RotatingFileHandler(
            log_path,
            maxBytes=max_bytes,
            backupCount=backup_count,
            encoding='utf-8'
        )
        handler.setLevel(level)
        handler.setFormatter(formatter)
        return handler

    def _setup_daily_handler(self,
                            filename: str,
                            level: int,
                            formatter: logging.Formatter,
                            backup_count: int) -> logging.handlers.TimedRotatingFileHandler:
        """일별 순환 파일 핸들러 설정"""
        log_path = os.path.join(self.logs_dir, filename)
        handler = logging.handlers.TimedRotatingFileHandler(
            log_path,
            when='midnight',
            interval=1,
            backupCount=backup_count,
            encoding='utf-8'
        )
        handler.suffix = '%Y-%m-%d'
        handler.setLevel(level)
        handler.setFormatter(formatter)
        return handler

    def _configure_uvicorn_logger(self, access_handler: logging.Handler) -> None:
        """Uvicorn 접근 로거 설정"""
        uvicorn_access_logger = logging.getLogger("uvicorn.access")
        uvicorn_access_logger.handlers = [access_handler]
        uvicorn_access_logger.propagate = False

    def _configure_application_loggers(self, log_level: str) -> None:
        """애플리케이션 로거들 설정"""
        for logger_name in self.APP_LOGGERS:
            logger = logging.getLogger(logger_name)
            logger.setLevel(getattr(logging, log_level.upper()))

    def _configure_noisy_loggers(self) -> None:
        """노이즈가 많은 써드파티 로거들 레벨 조정"""
        for logger_name in self.NOISY_LOGGERS:
            logger = logging.getLogger(logger_name)
            logger.setLevel(logging.WARNING)

    def setup_size_based_logging(self,
                                log_level: str = "INFO",
                                max_bytes: int = 10 * 1024 * 1024,  # 10MB
                                backup_count: int = 5,
                                json_format: bool = False) -> None:
        """
        크기 기반 로깅 설정

        Args:
            log_level: 로그 레벨
            max_bytes: 파일당 최대 크기 (바이트)
            backup_count: 백업 파일 개수
            json_format: JSON 형식 사용 여부
        """
        self._clear_existing_handlers()

        root_logger = logging.getLogger()
        root_logger.setLevel(getattr(logging, log_level.upper()))

        # 포매터 생성
        formatter = self._create_formatter(json_format)

        # 콘솔 핸들러
        console_handler = self._setup_console_handler(log_level)
        root_logger.addHandler(console_handler)

        # 애플리케이션 로그 파일 (모든 로그)
        app_handler = self._setup_file_handler(
            'app.log', logging.DEBUG, formatter, max_bytes, backup_count
        )
        root_logger.addHandler(app_handler)

        # 에러 로그 파일 (에러 레벨 이상만)
        error_handler = self._setup_file_handler(
            'error.log', logging.ERROR, formatter, max_bytes, backup_count
        )
        root_logger.addHandler(error_handler)

        # API 접근 로그 파일
        access_handler = self._setup_file_handler(
            'access.log', logging.INFO, formatter, max_bytes, backup_count
        )
        self._configure_uvicorn_logger(access_handler)

        # 특정 로거들 설정
        self._configure_application_loggers(log_level)
        self._configure_noisy_loggers()

    def setup_daily_rotation(self,
                           log_level: str = "INFO",
                           backup_count: int = 30) -> None:
        """
        일별 순환 로깅 설정

        Args:
            log_level: 로그 레벨
            backup_count: 보관할 백업 파일 수 (일 수)
        """
        self._clear_existing_handlers()

        root_logger = logging.getLogger()
        root_logger.setLevel(getattr(logging, log_level.upper()))

        # 포매터 생성
        formatter = self._create_formatter()

        # 콘솔 핸들러
        console_handler = self._setup_console_handler(log_level)
        root_logger.addHandler(console_handler)

        # 일별 순환 애플리케이션 로그 파일
        daily_handler = self._setup_daily_handler(
            'app.log', logging.DEBUG, formatter, backup_count
        )
        root_logger.addHandler(daily_handler)

        # 일별 순환 에러 로그 파일
        error_daily_handler = self._setup_daily_handler(
            'error.log', logging.ERROR, formatter, backup_count
        )
        root_logger.addHandler(error_daily_handler)

        # 일별 순환 접근 로그 파일
        access_daily_handler = self._setup_daily_handler(
            'access.log', logging.INFO, formatter, backup_count
        )
        self._configure_uvicorn_logger(access_daily_handler)

        # 특정 로거들 설정
        self._configure_application_loggers(log_level)
        self._configure_noisy_loggers()

    def get_structured_logger(self, name: str, **extra_fields) -> logging.Logger:
        """
        구조화된 로깅을 지원하는 로거 반환

        Args:
            name: 로거 이름
            **extra_fields: 추가할 필드들

        Returns:
            설정된 로거 인스턴스
        """
        logger = logging.getLogger(name)

        # 모든 로그 레코드에 추가 필드 설정
        if extra_fields:
            old_factory = logging.getLogRecordFactory()

            def record_factory(*args, **kwargs):
                record = old_factory(*args, **kwargs)
                record.extra = extra_fields
                return record

            logging.setLogRecordFactory(record_factory)

        return logger


def setup_logging(project_root: str,
                 log_level: str = "INFO",
                 rotation_type: str = "daily",
                 json_format: bool = False,
                 max_bytes: int = 10 * 1024 * 1024,
                 backup_count: int = 30) -> LoggerConfig:
    """
    지정된 설정으로 로깅 시스템 초기화

    Args:
        project_root: 프로젝트 루트 디렉토리
        log_level: 로그 레벨 (DEBUG, INFO, WARNING, ERROR)
        rotation_type: 로그 순환 방식 ("size" 또는 "daily")
        json_format: JSON 형식 사용 여부
        max_bytes: 파일당 최대 크기 (크기 기반 순환시)
        backup_count: 백업 파일 개수

    Returns:
        LoggerConfig 인스턴스
    """
    config = LoggerConfig(project_root)

    if rotation_type == LogRotationType.DAILY.value:
        config.setup_daily_rotation(log_level, backup_count)
    else:
        config.setup_size_based_logging(log_level, max_bytes, backup_count, json_format)

    return config