# -*- coding: utf-8 -*-
"""
Health Check API

Health monitoring endpoints for the anomaly detection service.
"""

from fastapi import APIRouter, Depends
from datetime import datetime
import time

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from core.dependencies import get_settings_dependency
from core.config import Settings
from .schemas import HealthResponse

router = APIRouter()

# Service start time
_start_time = time.time()

@router.get("/health", response_model=HealthResponse)
async def health_check(settings: Settings = Depends(get_settings_dependency)):
    """
    Health check endpoint

    Returns the current status of all service components.
    """
    uptime_seconds = time.time() - _start_time

    # Check actual model loading status
    model_loaded = False
    try:
        from services.detection.anomaly_detector import _anomaly_detector_instance
        model_loaded = _anomaly_detector_instance is not None and _anomaly_detector_instance.model_loaded
    except Exception:
        model_loaded = False

    # Component status
    components = {
        "model_loaded": model_loaded,
        "rule_engine": True,
        "risk_evaluator": True,
        "policy_engine": True,
        "api": True
    }

    # Overall status
    all_healthy = all(components.values())
    status = "healthy" if all_healthy else "unhealthy"

    return HealthResponse(
        status=status,
        model_loaded=model_loaded,
        components=components,
        uptime_seconds=uptime_seconds
    )

@router.get("/ping")
async def ping():
    """Simple ping endpoint"""
    return {"message": "pong", "timestamp": datetime.utcnow()}