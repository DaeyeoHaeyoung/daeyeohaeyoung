# -*- coding: utf-8 -*-
"""
이상탐지 통합 서비스

모든 모듈을 통합한 메인 이상탐지 서비스입니다.
ML 모델 + 룰 엔진 + 위험 평가 + 정책 결정을 통합 제공합니다.
"""

import os
import time
import torch
import numpy as np
from typing import Dict, List, Optional, Tuple
from transformers import AutoTokenizer
from pathlib import Path
import pickle
from src.core.dependencies import get_logger

try:
    from src.models.hybrid_model import HybridAnomalyDetector
    from src.api.schemas import AnomalyRequest, AnomalyResponse, AnomalyLabel, ReasonDetail
    from src.core.config import get_settings
    from src.services.rules.rule_engine import RuleEngine
    from src.services.risk.risk_evaluator import RiskEvaluator
    from src.services.risk.risk_types import RiskAssessment
    from src.services.policy.policy_engine import PolicyEngine
    from src.services.policy.policy_types import PolicyDecision
except ImportError:
    # 스탠드얼론 테스트용
    import sys
    import os
    sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
    from src.models.hybrid_model import HybridAnomalyDetector
    from src.api.schemas import AnomalyRequest, AnomalyResponse, AnomalyLabel, ReasonDetail
    from src.core.config import get_settings
    from src.services.rules.rule_engine import RuleEngine
    from src.services.risk.risk_evaluator import RiskEvaluator
    from src.services.risk.risk_types import RiskAssessment
    from src.services.policy.policy_engine import PolicyEngine
    from src.services.policy.policy_types import PolicyDecision

logger = get_logger(__name__)

class AnomalyDetector:
    """통합 이상탐지 서비스"""
    
    def __init__(self, config: Optional[Dict] = None):
        """이상탐지 서비스 초기화"""
        
        # 중앙화 설정 사용
        self.settings = get_settings()
        self.config = config or {}
        
        # 디바이스 설정
        device_setting = self.settings.device
        if device_setting == "auto":
            self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        else:
            self.device = torch.device(device_setting)
            
        self.start_time = time.time()
        
        # 설정에서 모델 구성 로드
        self.model_path = self.settings.get_absolute_model_path()
        self.tokenizer_name = self.settings.tokenizer_name
        self.max_length = self.settings.max_length
        
        # 레이블 매핑
        self.label_map = {0: "normal", 1: "ad", 2: "scam"}
        self.id2label = {0: AnomalyLabel.NORMAL, 1: AnomalyLabel.AD, 2: AnomalyLabel.SCAM}
        
        # 모델 및 토크나이저 초기화
        self.model = None
        self.tokenizer = None
        self.model_loaded = False
        
        # 모델 파일 존재 확인 - 없으면 초기화 실패
        if not Path(self.model_path).exists():
            error_msg = f"Critical Error: Model file not found at {self.model_path}. Service cannot start without the ML model."
            logger.error(error_msg)
            raise FileNotFoundError(error_msg)
        
        # Service modules initialization with centralized config
        self.rule_engine = RuleEngine()
        self.risk_evaluator = RiskEvaluator(self.settings.get_risk_config())
        self.policy_engine = PolicyEngine(self.settings.get_policy_config())
        
        # 초기화 시 모델 자동 로딩 - 실패하면 서비스 시작 불가
        success = self.load_model()
        if not success:
            error_msg = f"Critical Error: Failed to load ML model from {self.model_path}. Service cannot start."
            logger.error(error_msg)
            raise RuntimeError(error_msg)
        
        logger.info("AnomalyDetector initialized successfully with ML model loaded")
    
    def _find_model_path(self, default_path: str) -> str:
        """프로젝트 루트에서 모델 파일 경로 자동 탐지"""
        
        # 가능한 경로들
        possible_paths = [
            default_path,  # 기본 경로
            os.path.join("..", "..", default_path),  # src/services에서 실행 시
            os.path.abspath(default_path),  # 절대 경로
            os.path.abspath(os.path.join("..", "..", default_path))  # 절대 경로 + 상대
        ]
        
        for path in possible_paths:
            if os.path.exists(path):
                abs_path = os.path.abspath(path)
                logger.info(f"Model found at: {abs_path}")
                return abs_path
        
        # 모델 파일을 찾지 못한 경우
        logger.warning(f"Model file not found in any of these paths: {possible_paths}")
        return default_path
    
    def load_model(self) -> bool:
        """모델 및 토크나이저 로드"""
        try:
            # 토크나이저 로드
            logger.info(f"Loading tokenizer: {self.tokenizer_name}")
            self.tokenizer = AutoTokenizer.from_pretrained(self.tokenizer_name)
            
            # 모델 로드
            logger.info(f"Loading model from: {self.model_path}")
            
            if not Path(self.model_path).exists():
                logger.error(f"Model file not found: {self.model_path}")
                return False
            
            # 체크포인트 로드 및 설정 확인
            checkpoint = torch.load(self.model_path, map_location=self.device, weights_only=False)
            
            # 저장된 모델 설정 사용
            model_config = checkpoint.get('config', {}).get('model', {})
            
            # 모델 초기화 (저장된 설정 사용)
            self.model = HybridAnomalyDetector(
                model_name=model_config.get('base_model', self.tokenizer_name),
                num_classes=model_config.get('num_classes', 3),
                metadata_dim=model_config.get('metadata_dim', 2),
                hidden_size=model_config.get('hidden_size', 768),
                dropout_rate=model_config.get('dropout_rate', 0.1)
            )
            
            if 'model_state_dict' in checkpoint:
                self.model.load_state_dict(checkpoint['model_state_dict'])
            else:
                self.model.load_state_dict(checkpoint)
            
            self.model.to(self.device)
            self.model.eval()
            
            self.model_loaded = True
            logger.info("Model loaded successfully")
            return True
            
        except Exception as e:
            logger.error(f"Failed to load model: {str(e)}")
            self.model_loaded = False
            return False
    
    def preprocess_text(self, title: str, description: str) -> torch.Tensor:
        """텍스트 전처리 및 토크나이징"""
        
        # 텍스트 결합 (제목 + 내용)
        combined_text = f"{title} [SEP] {description}"
        
        # 토크나이징
        encoding = self.tokenizer(
            combined_text,
            truncation=True,
            padding="max_length",
            max_length=self.max_length,
            return_tensors="pt"
        )
        
        return {
            'input_ids': encoding['input_ids'].to(self.device),
            'attention_mask': encoding['attention_mask'].to(self.device)
        }
    
    def preprocess_metadata(self, post_count: int, account_age: int) -> torch.Tensor:
        """메타데이터 전처리 및 정규화"""
        
        # 로그 변환 및 정규화
        post_count_norm = np.log1p(post_count) / 10.0  # log(1+x) / 10
        account_age_norm = np.log1p(account_age) / 10.0  # log(1+x) / 10
        
        metadata = torch.tensor([post_count_norm, account_age_norm], dtype=torch.float32)
        return metadata.unsqueeze(0).to(self.device)  # 배치 차원 추가
    
    def predict_ml_model(self, text_inputs: Dict, metadata_inputs: torch.Tensor) -> Tuple[Dict[str, float], str]:
        """ML 모델 추론"""
        
        if not self.model_loaded or self.model is None:
            raise RuntimeError("ML model not loaded. Service cannot operate without the model.")
        
        try:
            with torch.no_grad():
                # 모델 추론
                logits = self.model(
                    input_ids=text_inputs['input_ids'],
                    attention_mask=text_inputs['attention_mask'],
                    metadata=metadata_inputs
                )
                
                # 확률 계산
                probs = torch.softmax(logits, dim=-1)
                probs_np = probs.cpu().numpy()[0]  # 첫 번째 배치 항목
                
                # 확률 딕셔너리 생성
                prob_dict = {
                    self.label_map[i]: float(probs_np[i]) for i in range(len(probs_np))
                }
                
                # 예측 레이블
                predicted_id = torch.argmax(probs, dim=-1).item()
                predicted_label = self.label_map[predicted_id]
                
                logger.debug(f"ML model prediction: {predicted_label}, probs: {prob_dict}")
                return prob_dict, predicted_label
                
        except Exception as e:
            logger.error(f"ML model prediction failed: {str(e)}")
            raise RuntimeError(f"ML model prediction failed: {str(e)}")
    
    def predict(self, request: AnomalyRequest) -> AnomalyResponse:
        """통합 이상탐지 예측"""

        start_time = time.time()

        try:
            # 성능 측정을 위한 로깅
            logger.debug(f"Starting prediction with model_loaded: {self.model_loaded}")
            # 1. 입력 검증
            self._validate_request(request)
            
            # 2. 텍스트 전처리
            text_inputs = self.preprocess_text(request.title, request.description)
            metadata_inputs = self.preprocess_metadata(
                request.owner_post_count_30d, 
                request.owner_account_age_days
            )
            
            # 3. ML 모델 추론
            model_probs, predicted_label = self.predict_ml_model(text_inputs, metadata_inputs)
            
            # 4. 룰 기반 탐지
            rule_results = self.rule_engine.detect_all_rules(
                request.title,
                request.description,
                request.owner_post_count_30d,
                request.owner_account_age_days
            )
            
            # 5. 위험점수 산출
            risk_assessment = self.risk_evaluator.calculate_total_risk_score(
                model_probs,
                rule_results,
                request.owner_account_age_days,
                request.owner_post_count_30d
            )
            
            # 6. 정책 결정
            policy_decision = self.policy_engine.suggest_action(
                risk_assessment,
                predicted_label,
                rule_results
            )
            
            # 7. 응답 구성
            processing_time = (time.time() - start_time) * 1000  # ms
            
            response = self._build_response(
                model_probs=model_probs,
                predicted_label=predicted_label,
                rule_results=rule_results,
                risk_assessment=risk_assessment,
                policy_decision=policy_decision,
                request=request,
                processing_time=processing_time
            )
            
            logger.info(f"Prediction completed: {response.label} ({response.action_suggestion}) "
                       f"in {processing_time:.1f}ms")
            
            return response
            
        except Exception as e:
            logger.error(f"Prediction failed: {str(e)}")
            raise
    
    def _validate_request(self, request: AnomalyRequest):
        """요청 유효성 검사"""
        
        if not request.title.strip():
            raise ValueError("Title cannot be empty")
        
        if not request.description.strip():
            raise ValueError("Description cannot be empty")
        
        if request.owner_post_count_30d < 0:
            raise ValueError("Post count cannot be negative")
        
        if request.owner_account_age_days < 0:
            raise ValueError("Account age cannot be negative")
    
    def _build_response(
        self,
        model_probs: Dict[str, float],
        predicted_label: str,
        rule_results: Dict,
        risk_assessment: RiskAssessment,
        policy_decision: PolicyDecision,
        request: AnomalyRequest,
        processing_time: float
    ) -> AnomalyResponse:
        """응답 객체 구성"""
        
        # 탐지된 룰 추출
        all_rules = rule_results.get("all_rules", [])
        rule_hits = [rule.rule_name for rule in all_rules]
        
        # 위험점수 구성요소
        risk_components = {}
        for comp in risk_assessment.components:
            risk_components[comp.name.replace("_component", "_contrib")] = comp.contribution
        
        # 계정 메타 정보
        owner_meta = {
            "account_age_days": request.owner_account_age_days,
            "post_count_30d": request.owner_post_count_30d
        }
        
        # 모델 신뢰도 (최대 확률값)
        model_confidence = max(model_probs.values())
        
        # 근거 상세 정보
        reasons = ReasonDetail(
            rule_hits=rule_hits,
            owner_meta=owner_meta,
            model_confidence=model_confidence,
            risk_components=risk_components,
            risk_factors=policy_decision.risk_factors
        )
        
        # 최종 응답
        response = AnomalyResponse(
            label=AnomalyLabel(predicted_label),
            scores=model_probs,
            risk_score=risk_assessment.total_risk_score,
            risk_level=risk_assessment.risk_level,
            action_suggestion=policy_decision.action,
            confidence=policy_decision.confidence,
            reasons=reasons,
            processing_time_ms=processing_time
        )
        
        return response
    
    def get_health_status(self) -> Dict:
        """서비스 헬스체크"""
        
        uptime = time.time() - self.start_time
        
        components = {
            "model_loaded": self.model_loaded,
            "rule_engine": True,
            "risk_evaluator": True,
            "policy_engine": True
        }
        
        all_healthy = all(components.values())
        
        return {
            "status": "healthy" if all_healthy else "unhealthy",
            "model_loaded": self.model_loaded,
            "components": components,
            "uptime_seconds": uptime
        }
    
    def get_model_info(self) -> Dict:
        """모델 정보 반환"""
        
        return {
            "model_path": self.model_path,
            "tokenizer_name": self.tokenizer_name,
            "device": str(self.device),
            "max_length": self.max_length,
            "model_loaded": self.model_loaded,
            "num_classes": 3,
            "labels": list(self.label_map.values())
        }

# 전역 서비스 인스턴스 (싱글톤)
_anomaly_detector_instance = None

def get_anomaly_detector(config: Optional[Dict] = None) -> AnomalyDetector:
    """이상탐지 서비스 인스턴스 반환 (싱글톤 패턴)"""
    global _anomaly_detector_instance
    
    if _anomaly_detector_instance is None:
        _anomaly_detector_instance = AnomalyDetector(config)
    
    return _anomaly_detector_instance
