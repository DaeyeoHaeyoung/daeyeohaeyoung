# -*- coding: utf-8 -*-
"""
Service Layer Tests

Tests for the anomaly detection service components.
"""

import pytest
from src.services.anomaly_detector import get_anomaly_detector
from src.schemas import AnomalyLabel, PolicyAction, RiskLevel

class TestAnomalyDetector:
    """Test anomaly detector service"""
    
    def test_detector_initialization(self):
        """Test that detector initializes correctly"""
        detector = get_anomaly_detector()
        assert detector is not None
        assert detector.model_loaded is True
        assert detector.rule_engine is not None
        assert detector.risk_evaluator is not None
        assert detector.policy_engine is not None
    
    def test_high_risk_scam_detection(self, sample_requests, detector):
        """Test high-risk scam detection"""
        scam_request = sample_requests[0]["request"]  # High-risk scam
        
        response = detector.predict(scam_request)
        
        # Assertions
        assert response.label in [AnomalyLabel.SCAM, AnomalyLabel.AD]
        assert response.risk_score > 0.5
        assert response.action_suggestion in [PolicyAction.REVIEW_HARD, PolicyAction.BLOCK]
        assert len(response.reasons.rule_hits) > 0
        assert response.processing_time_ms > 0
    
    def test_normal_content_detection(self, sample_requests, detector):
        """Test normal content detection"""
        normal_request = sample_requests[2]["request"]  # Low-risk normal
        
        response = detector.predict(normal_request)
        
        # Assertions
        assert response.risk_score < 0.7  # Should be lower risk
        assert response.action_suggestion in [PolicyAction.ALLOW, PolicyAction.REVIEW_LIGHT]
        assert response.processing_time_ms > 0
    
    def test_batch_detection_consistency(self, sample_requests, detector):
        """Test that detector produces consistent results"""
        request = sample_requests[0]["request"]
        
        # Run detection multiple times
        results = []
        for _ in range(3):
            response = detector.predict(request)
            results.append({
                "label": response.label,
                "risk_score": response.risk_score,
                "action": response.action_suggestion
            })
        
        # Results should be consistent
        assert all(r["label"] == results[0]["label"] for r in results)
        assert all(abs(r["risk_score"] - results[0]["risk_score"]) < 0.01 for r in results)
        assert all(r["action"] == results[0]["action"] for r in results)

class TestRuleEngine:
    """Test rule engine"""
    
    def test_rule_detection(self, detector):
        """Test rule detection functionality"""
        rule_engine = detector.rule_engine
        
        # Test scam keywords
        scam_results = rule_engine.detect_text_rules(
            "급매 선입금", 
            "택배거래 오픈챗으로 연락주세요"
        )
        assert len(scam_results) > 0
        
        # Test ad keywords
        ad_results = rule_engine.detect_text_rules(
            "[광고] 할인 이벤트", 
            "50% 할인!!! 지금 신청하세요!!!"
        )
        assert len(ad_results) > 0

class TestRiskEvaluator:
    """Test risk evaluator"""
    
    def test_risk_calculation(self, detector):
        """Test risk calculation"""
        risk_evaluator = detector.risk_evaluator
        
        # High risk scenario
        model_probs = {"normal": 0.1, "ad": 0.2, "scam": 0.7}
        rule_results = {"all_rules": []}  # Simplified
        
        assessment = risk_evaluator.calculate_total_risk_score(
            model_probs, rule_results, 5, 30  # New account, high posting
        )
        
        assert 0 <= assessment.total_risk_score <= 1
        assert assessment.risk_level in [level for level in RiskLevel]
        assert 0 <= assessment.confidence <= 1

class TestPolicyEngine:
    """Test policy engine"""
    
    def test_policy_decisions(self, detector):
        """Test policy decision making"""
        policy_engine = detector.policy_engine
        risk_evaluator = detector.risk_evaluator
        
        # Create mock risk assessment
        model_probs = {"normal": 0.1, "ad": 0.2, "scam": 0.7}
        rule_results = {"all_rules": []}
        
        risk_assessment = risk_evaluator.calculate_total_risk_score(
            model_probs, rule_results, 5, 30
        )
        
        decision = policy_engine.suggest_action(
            risk_assessment, "scam", rule_results
        )
        
        assert decision.action in [action for action in PolicyAction]
        assert 0 <= decision.confidence <= 1
        assert len(decision.reason) > 0