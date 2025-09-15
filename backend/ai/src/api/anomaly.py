# -*- coding: utf-8 -*-
"""
Anomaly Detection API

REST API endpoints for anomaly detection service.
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
    Detect anomalies in user-generated content
    
    Analyzes the provided content using ML model, rule-based detection,
    risk evaluation, and policy decision systems.
    
    Args:
        request: Anomaly detection request containing title, description, and user metadata
        
    Returns:
        AnomalyResponse: Detection results with risk score and recommended action
        
    Raises:
        HTTPException: If detection fails or service is unavailable
    """
    try:
        # Get anomaly detector instance
        detector = get_anomaly_detector()
        
        # Perform detection
        result = detector.predict(request)
        
        logger.info(
            f"Anomaly detection completed: {result.label.value} "
            f"(risk: {result.risk_score:.3f}, action: {result.action_suggestion.value})"
        )
        
        return result
        
    except FileNotFoundError as e:
        logger.error(f"Model file not found: {str(e)}")
        raise HTTPException(
            status_code=503,
            detail="Service unavailable: ML model not loaded"
        )
        
    except RuntimeError as e:
        logger.error(f"Runtime error during detection: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="Internal error during anomaly detection"
        )
        
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="Unexpected error occurred"
        )

@router.post("/detect/batch")
async def detect_batch_anomalies(
    requests: list[AnomalyRequest],
    settings: Settings = Depends(get_settings_dependency)
) -> list[AnomalyResponse]:
    """
    Batch anomaly detection for multiple requests
    
    Args:
        requests: List of anomaly detection requests
        
    Returns:
        List of detection results
    """
    if len(requests) > 100:
        raise HTTPException(
            status_code=400,
            detail="Batch size too large. Maximum 100 requests allowed."
        )
    
    try:
        detector = get_anomaly_detector()
        results = []
        
        for req in requests:
            result = detector.predict(req)
            results.append(result)
            
        logger.info(f"Batch detection completed for {len(requests)} requests")
        return results
        
    except Exception as e:
        logger.error(f"Batch detection failed: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="Batch detection failed"
        )