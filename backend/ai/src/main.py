# -*- coding: utf-8 -*-
"""
FastAPI Application Entry Point

Main application for AI-powered anomaly detection service.
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
import time
import logging

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from core.config import get_settings
from core.dependencies import setup_logging, get_logger
from api.anomaly import router as anomaly_router
from api.health import router as health_router

# Get settings
settings = get_settings()

# Setup logging
setup_logging(settings)
logger = get_logger(__name__)

# Create FastAPI application
app = FastAPI(
    title=settings.api_title,
    version=settings.api_version,
    description=settings.api_description,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add timing middleware
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(process_time)
    return response

# Include routers
app.include_router(health_router, prefix="/api/v1", tags=["Health"])
app.include_router(anomaly_router, prefix="/api/v1", tags=["Anomaly Detection"])

@app.on_event("startup")
async def startup_event():
    """Application startup event"""
    logger.info(f"Starting {settings.api_title} v{settings.api_version}")
    logger.info(f"Model path: {settings.get_absolute_model_path()}")

    # 모델 사전 로드
    try:
        from services.detection.anomaly_detector import get_anomaly_detector
        logger.info("Pre-loading AI model...")
        start_time = time.time()

        detector = get_anomaly_detector()
        load_time = time.time() - start_time

        logger.info(f"AI model loaded successfully in {load_time:.2f} seconds")
        logger.info("Server is ready to handle requests")
    except Exception as e:
        logger.error(f"Failed to pre-load AI model: {str(e)}")
        logger.error("Server will start but first request may be slow")

@app.on_event("shutdown")
async def shutdown_event():
    """Application shutdown event"""
    logger.info("Shutting down application")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "src.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level=settings.log_level.lower()
    )