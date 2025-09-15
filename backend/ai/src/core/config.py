# -*- coding: utf-8 -*-
"""
Central Configuration Management

Manages all application settings centrally.
"""

import os
from typing import Dict, Any, Optional
from pathlib import Path

class Settings:
    """Application Settings"""
    
    def __init__(self):
        # Project root path
        self.project_root = str(Path(__file__).parent.parent.parent)
        
        # Model settings
        self.model_path = "data/models/best_model.pt"
        self.tokenizer_name = "monologg/koelectra-small-v3-discriminator"
        self.max_length = 512
        
        # Device settings
        self.device = "auto"  # auto, cpu, cuda
        
        # Risk evaluation settings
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
        
        # Policy settings
        self.policy_thresholds = {
            "BLOCK": 0.85,
            "REVIEW_HARD": 0.70,
            "REVIEW_LIGHT": 0.50,
            "ALLOW": 0.0
        }
        
        # API settings
        self.api_title = "Anomaly Detection API"
        self.api_version = "1.0.0"
        self.api_description = "AI-powered anomaly detection service"
        
        # Logging settings
        self.log_level = "INFO"
        self.log_format = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    
    def get_absolute_model_path(self) -> str:
        """Get absolute path of model file"""
        if os.path.isabs(self.model_path):
            return self.model_path
        return os.path.join(self.project_root, self.model_path)
    
    def get_risk_config(self) -> Dict[str, Any]:
        """Get risk evaluation configuration"""
        return {
            "weights": self.risk_weights,
            "thresholds": self.risk_thresholds
        }
    
    def get_policy_config(self) -> Dict[str, Any]:
        """Get policy configuration"""
        return {
            "thresholds": self.policy_thresholds
        }

# Global settings instance
settings = Settings()

def get_settings() -> Settings:
    """Get settings instance"""
    return settings