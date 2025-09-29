# -*- coding: utf-8 -*-
"""
정책 룰 강화 로직

스캠 패턴과 계정 위험도에 따른 정책 강화 규칙을 처리합니다.
"""

from typing import Dict, List, Tuple, Optional
from src.core.dependencies import get_logger

try:
    from src.services.policy.policy_types import PolicyAction, PolicyThresholds
    from src.services.rules.rule_engine import RuleResult, RuleType
except ImportError:
    from policy_types import PolicyAction, PolicyThresholds
    from rule_engine import RuleResult, RuleType

logger = get_logger(__name__)

class PolicyRuleEnhancer:
    """정책 룰 강화 처리기"""
    
    def __init__(self, config: Optional[Dict] = None):
        """정책 룰 강화기 초기화"""
        
        if config:
            self.scam_rules = config.get("scam_rules", PolicyThresholds.DEFAULT_SCAM_RULES)
            self.account_rules = config.get("account_rules", PolicyThresholds.DEFAULT_ACCOUNT_RULES)
        else:
            self.scam_rules = PolicyThresholds.DEFAULT_SCAM_RULES
            self.account_rules = PolicyThresholds.DEFAULT_ACCOUNT_RULES
    
    def apply_rule_enhancements(
        self,
        base_action: PolicyAction,
        risk_score: float,
        rule_results: Dict[str, List[RuleResult]]
    ) -> Tuple[PolicyAction, float]:
        """룰 기반 정책 강화 적용"""
        
        enhanced_action = base_action
        score_adjustment = 0.0
        
        # 1. 스캠 패턴 기반 액션 강화
        enhanced_action = self._apply_scam_pattern_boost(
            enhanced_action, rule_results
        )
        
        # 2. 계정 위험도 기반 임계값 조정
        score_adjustment = self._apply_account_risk_adjustment(
            rule_results
        )
        
        logger.debug(f"정책 강화 적용: {base_action} -> {enhanced_action}, 점수조정: {score_adjustment}")
        
        return enhanced_action, score_adjustment
    
    def _apply_scam_pattern_boost(
        self,
        action: PolicyAction,
        rule_results: Dict[str, List[RuleResult]]
    ) -> PolicyAction:
        """스캠 패턴 탐지 시 액션 강화"""
        
        scam_rules = rule_results.get("scam", [])
        if not scam_rules:
            return action
        
        # 가장 강한 강화 정책 찾기
        max_boost_level = 0
        for rule in scam_rules:
            rule_name = rule.rule_name
            if rule_name in self.scam_rules:
                boost_action = self.scam_rules[rule_name]["action_boost"]
                boost_level = self._get_action_level(boost_action)
                max_boost_level = max(max_boost_level, boost_level)
        
        if max_boost_level > 0:
            current_level = self._get_action_level(action.value)
            final_level = max(current_level, max_boost_level)
            enhanced_action = self._get_action_from_level(final_level)
            
            logger.info(f"스캠 패턴 강화: {action.value} -> {enhanced_action}")
            return PolicyAction(enhanced_action)
        
        return action
    
    def _apply_account_risk_adjustment(
        self,
        rule_results: Dict[str, List[RuleResult]]
    ) -> float:
        """계정 위험도 기반 점수 조정"""
        
        account_rules = rule_results.get("account", [])
        if not account_rules:
            return 0.0
        
        total_adjustment = 0.0
        for rule in account_rules:
            rule_name = rule.rule_name
            if rule_name in self.account_rules:
                adjustment = self.account_rules[rule_name]["threshold_reduction"]
                total_adjustment += adjustment
                logger.debug(f"계정 위험 조정: {rule_name} -> {adjustment}")
        
        return min(total_adjustment, 0.3)  # 최대 0.3점까지만 조정
    
    def _get_action_level(self, action: str) -> int:
        """액션의 레벨 반환 (높을수록 강함)"""
        levels = {
            "ALLOW": 0,
            "REVIEW_LIGHT": 1,
            "REVIEW_HARD": 2,
            "BLOCK": 3
        }
        return levels.get(action, 0)
    
    def _get_action_from_level(self, level: int) -> str:
        """레벨로부터 액션 반환"""
        actions = {
            0: "ALLOW",
            1: "REVIEW_LIGHT",
            2: "REVIEW_HARD",
            3: "BLOCK"
        }
        return actions.get(level, "ALLOW")
    
    def get_enhancement_details(
        self,
        rule_results: Dict[str, List[RuleResult]]
    ) -> Dict:
        """강화 적용 세부사항 반환"""
        
        details = {
            "scam_patterns": [],
            "account_risks": [],
            "total_boost": 0
        }
        
        # 스캠 패턴 정보
        scam_rules = rule_results.get("scam", [])
        for rule in scam_rules:
            if rule.rule_name in self.scam_rules:
                boost_info = self.scam_rules[rule.rule_name]
                details["scam_patterns"].append({
                    "rule": rule.rule_name,
                    "action_boost": boost_info["action_boost"],
                    "confidence_boost": boost_info["confidence_boost"]
                })
        
        # 계정 위험 정보
        account_rules = rule_results.get("account", [])
        for rule in account_rules:
            if rule.rule_name in self.account_rules:
                adjustment_info = self.account_rules[rule.rule_name]
                details["account_risks"].append({
                    "rule": rule.rule_name,
                    "threshold_reduction": adjustment_info["threshold_reduction"]
                })
        
        return details