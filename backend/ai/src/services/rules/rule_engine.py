"""
룰 기반 이상탐지 엔진

텍스트 패턴과 메타데이터 기반으로 사기/광고 패턴을 탐지하는 룰 엔진입니다.
키워드 매칭, 패턴 분석, 계정 메타 분석을 통해 위험 요소를 식별합니다.
"""

import re
from typing import List, Dict, Set, Optional, Tuple
from src.core.dependencies import get_logger
from dataclasses import dataclass
from enum import Enum

logger = get_logger(__name__)

class RuleType(Enum):
    """룰 타입 정의"""
    SCAM = "scam"
    AD = "ad" 
    ACCOUNT_RISK = "account_risk"

@dataclass
class RuleResult:
    """룰 탐지 결과"""
    rule_type: RuleType
    rule_name: str
    confidence: float
    matched_text: Optional[str] = None
    description: str = ""

class RuleEngine:
    """룰 기반 탐지 엔진"""
    
    def __init__(self):
        """룰 엔진 초기화"""
        self.scam_rules = self._load_scam_rules()
        self.ad_rules = self._load_ad_rules()
        self.account_rules = self._load_account_rules()
        
        logger.info(f"Rule Engine initialized with {len(self.scam_rules)} scam rules, "
                   f"{len(self.ad_rules)} ad rules, {len(self.account_rules)} account rules")
    
    def _load_scam_rules(self) -> Dict[str, Dict]:
        """사기 탐지 룰 정의"""
        return {
            "HOT_DEAL": {
                "keywords": ["초특가", "대박", "파격", "핫딜", "특가", "깜짝", "한정"],
                "confidence": 0.7,
                "description": "과도한 할인/특가 어필"
            },
            "PREPAYMENT": {
                "keywords": ["선입금", "선결제", "먼저 입금", "보증금", "계약금", "예치금"],
                "confidence": 0.9,
                "description": "선입금 요구"
            },
            "OPENCHAT_LINK": {
                "keywords": ["openchat", "오픈채팅", "오픈챗", "카톡", "카카오톡", "채팅방"],
                "confidence": 0.8,
                "description": "외부 채팅방 유도"
            },
            "DELIVERY_SCAM": {
                "keywords": ["택배 발송", "택배로", "배송", "직거래 불가", "비대면"],
                "confidence": 0.6,
                "description": "택배 거래 유도"
            },
            "EXTERNAL_LINK": {
                "patterns": [
                    r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\\(\\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+',
                    r'[a-zA-Z0-9.-]+\.(com|co\.kr|net|org)',
                    r'bit\.ly|tinyurl|goo\.gl'
                ],
                "confidence": 0.7,
                "description": "외부 링크 포함"
            },
            "CONTACT_INFO": {
                "patterns": [
                    r'010[-\s]?\d{4}[-\s]?\d{4}',  # 전화번호
                    r'[0-9]{2,3}[-\s]?[0-9]{3,4}[-\s]?[0-9]{4}',  # 일반 전화번호
                    r'@[a-zA-Z0-9]+',  # 이메일/계정
                ],
                "confidence": 0.5,
                "description": "개인 연락처 노출"
            },
            "URGENT_DEAL": {
                "keywords": ["급처", "급매", "오늘만", "한정", "마감임박", "서두르", "빠른"],
                "confidence": 0.6,
                "description": "급하게 거래 유도"
            }
        }
    
    def _load_ad_rules(self) -> Dict[str, Dict]:
        """광고 탐지 룰 정의"""
        return {
            "AD_TAG": {
                "patterns": [r'\[광고\]', r'\[홍보\]', r'\[업체\]', r'\[협찬\]'],
                "confidence": 1.0,
                "description": "광고 태그 명시"
            },
            "DISCOUNT": {
                "keywords": ["할인", "%", "퍼센트", "원가", "반값", "세일"],
                "patterns": [r'\d+%', r'\d+퍼센트'],
                "confidence": 0.7,
                "description": "할인 혜택 강조"
            },
            "EVENT": {
                "keywords": ["이벤트", "프로모션", "혜택", "이벤트", "기획전", "특별"],
                "confidence": 0.6,
                "description": "이벤트/프로모션"
            },
            "BUSINESS_INFO": {
                "keywords": ["업체", "사업자", "회사", "대표", "매장", "지점"],
                "confidence": 0.5,
                "description": "사업체 정보"
            },
            "EXCESSIVE_EMOJI": {
                "patterns": [r'[😀-🙏✨💎🎉🎊🔥💰]{3,}'],  # 이모지 3개 이상 연속
                "confidence": 0.4,
                "description": "과도한 이모지 사용"
            },
            "EXCESSIVE_EXCLAMATION": {
                "patterns": [r'!{3,}', r'!.*!.*!'],  # 느낌표 과도 사용
                "confidence": 0.3,
                "description": "과도한 강조 표현"
            }
        }
    
    def _load_account_rules(self) -> Dict[str, Dict]:
        """계정 메타 위험 탐지 룰"""
        return {
            "NEW_ACCOUNT": {
                "condition": lambda age: age < 14,
                "confidence": 0.8,
                "description": "신규 계정 (14일 미만)"
            },
            "VERY_NEW_ACCOUNT": {
                "condition": lambda age: age < 7,
                "confidence": 0.9,
                "description": "매우 신규 계정 (7일 미만)"
            },
            "HIGH_POST_FREQUENCY": {
                "condition": lambda count: count > 20,
                "confidence": 0.7,
                "description": "높은 게시 빈도 (30일 20건 초과)"
            },
            "SUSPICIOUS_RATIO": {
                "condition": lambda age, count: count / max(age, 1) > 0.5,
                "confidence": 0.6,
                "description": "의심스러운 게시 비율"
            },
            "SPAM_PATTERN": {
                "condition": lambda age, count: age < 30 and count > 10,
                "confidence": 0.8,
                "description": "스팸성 게시 패턴"
            }
        }
    
    def detect_text_rules(self, title: str, description: str) -> List[RuleResult]:
        """텍스트 기반 룰 탐지"""
        text = f"{title} {description}".lower()
        results = []
        
        # 사기 룰 탐지
        scam_results = self._apply_text_rules(text, self.scam_rules, RuleType.SCAM, title, description)
        results.extend(scam_results)
        
        # 광고 룰 탐지
        ad_results = self._apply_text_rules(text, self.ad_rules, RuleType.AD, title, description)
        results.extend(ad_results)
        
        logger.debug(f"Detected {len(results)} text rules: {[r.rule_name for r in results]}")
        return results
    
    def _apply_text_rules(self, text: str, rules: Dict, rule_type: RuleType, title: str, description: str) -> List[RuleResult]:
        """텍스트 룰 적용"""
        results = []
        
        for rule_name, rule_config in rules.items():
            matched_text = None
            
            # 키워드 매칭
            if "keywords" in rule_config:
                for keyword in rule_config["keywords"]:
                    if keyword.lower() in text:
                        matched_text = keyword
                        break
            
            # 패턴 매칭 (키워드로 매칭되지 않은 경우만)
            if matched_text is None and "patterns" in rule_config:
                for pattern in rule_config["patterns"]:
                    match = re.search(pattern, text, re.IGNORECASE)
                    if match:
                        matched_text = match.group(0)
                        break
            
            # 룰 매칭된 경우 결과 추가
            if matched_text:
                result = RuleResult(
                    rule_type=rule_type,
                    rule_name=rule_name,
                    confidence=rule_config["confidence"],
                    matched_text=matched_text,
                    description=rule_config["description"]
                )
                results.append(result)
        
        return results
    
    def detect_account_rules(self, post_count_30d: int, account_age_days: int) -> List[RuleResult]:
        """계정 메타 기반 룰 탐지"""
        results = []
        
        for rule_name, rule_config in self.account_rules.items():
            condition_func = rule_config["condition"]
            
            # 조건 함수 파라미터에 따라 다르게 호출
            try:
                if rule_name in ["SUSPICIOUS_RATIO", "SPAM_PATTERN"]:
                    is_matched = condition_func(account_age_days, post_count_30d)
                else:
                    if rule_name in ["NEW_ACCOUNT", "VERY_NEW_ACCOUNT"]:
                        is_matched = condition_func(account_age_days)
                    else:  # HIGH_POST_FREQUENCY
                        is_matched = condition_func(post_count_30d)
                
                if is_matched:
                    result = RuleResult(
                        rule_type=RuleType.ACCOUNT_RISK,
                        rule_name=rule_name,
                        confidence=rule_config["confidence"],
                        matched_text=f"age:{account_age_days}, posts:{post_count_30d}",
                        description=rule_config["description"]
                    )
                    results.append(result)
                    
            except Exception as e:
                logger.warning(f"Error applying account rule {rule_name}: {e}")
        
        logger.debug(f"Detected {len(results)} account rules: {[r.rule_name for r in results]}")
        return results
    
    def detect_all_rules(self, title: str, description: str, post_count_30d: int, account_age_days: int) -> Dict[str, List[RuleResult]]:
        """모든 룰 탐지 수행"""
        
        # 텍스트 룰 탐지
        text_results = self.detect_text_rules(title, description)
        
        # 계정 룰 탐지
        account_results = self.detect_account_rules(post_count_30d, account_age_days)
        
        # 타입별로 분류
        scam_results = [r for r in text_results if r.rule_type == RuleType.SCAM]
        ad_results = [r for r in text_results if r.rule_type == RuleType.AD]
        
        results = {
            "scam_rules": scam_results,
            "ad_rules": ad_results, 
            "account_rules": account_results,
            "all_rules": text_results + account_results
        }
        
        logger.info(f"Total rules detected - Scam: {len(scam_results)}, "
                   f"Ad: {len(ad_results)}, Account: {len(account_results)}")
        
        return results
    
    def get_rule_hits_summary(self, results: Dict[str, List[RuleResult]]) -> List[str]:
        """룰 히트 요약 리스트 반환 (API 응답용)"""
        all_rules = results.get("all_rules", [])
        return [result.rule_name for result in all_rules]
    
    def calculate_rule_score(self, results: Dict[str, List[RuleResult]]) -> Dict[str, float]:
        """룰 기반 점수 계산"""
        all_rules = results.get("all_rules", [])
        
        if not all_rules:
            return {
                "scam_rule_score": 0.0,
                "ad_rule_score": 0.0,
                "account_rule_score": 0.0,
                "overall_rule_score": 0.0
            }
        
        # 타입별 점수 계산 (최대 신뢰도 사용)
        scam_scores = [r.confidence for r in results.get("scam_rules", [])]
        ad_scores = [r.confidence for r in results.get("ad_rules", [])]
        account_scores = [r.confidence for r in results.get("account_rules", [])]
        
        scam_rule_score = max(scam_scores) if scam_scores else 0.0
        ad_rule_score = max(ad_scores) if ad_scores else 0.0
        account_rule_score = max(account_scores) if account_scores else 0.0
        
        # 전체 룰 점수 (가중 평균)
        overall_rule_score = (
            scam_rule_score * 0.5 +
            ad_rule_score * 0.3 +
            account_rule_score * 0.2
        )
        
        return {
            "scam_rule_score": scam_rule_score,
            "ad_rule_score": ad_rule_score, 
            "account_rule_score": account_rule_score,
            "overall_rule_score": overall_rule_score
        }
    
    def get_rule_details(self, results: Dict[str, List[RuleResult]]) -> Dict[str, List[Dict]]:
        """룰 상세 정보 반환 (디버깅/분석용)"""
        details = {}
        
        for category, rule_results in results.items():
            if category == "all_rules":
                continue
                
            details[category] = []
            for result in rule_results:
                details[category].append({
                    "rule_name": result.rule_name,
                    "confidence": result.confidence,
                    "matched_text": result.matched_text,
                    "description": result.description
                })
        
        return details

# 테스트 코드
if __name__ == "__main__":
    import json
    
    # 로깅 설정 (테스트용)
    import logging
    logging.basicConfig(level=logging.DEBUG)
    
    # 룰 엔진 초기화
    rule_engine = RuleEngine()
    
    # 테스트 케이스
    test_cases = [
        {
            "title": "아이폰 15 초특가",
            "description": "선입금시 택배 발송, 카톡 openchat 링크...",
            "post_count_30d": 12,
            "account_age_days": 8,
            "expected": "scam"
        },
        {
            "title": "[광고] 렌탈 서비스 할인 이벤트",
            "description": "9월 한정 최대 50% 할인! 지금 신청하세요.",
            "post_count_30d": 25,
            "account_age_days": 30,
            "expected": "ad"
        },
        {
            "title": "중고 자전거 대여합니다",
            "description": "성심당 앞에서 하루 5천원에 대여 가능합니다.",
            "post_count_30d": 2,
            "account_age_days": 365,
            "expected": "normal"
        }
    ]
    
    print("=" * 60)
    print("Rule Engine Test Results")
    print("=" * 60)
    
    for i, case in enumerate(test_cases, 1):
        print(f"\n[Test Case {i}] - Expected: {case['expected']}")
        print(f"Title: {case['title']}")
        print(f"Description: {case['description'][:50]}...")
        
        # 룰 탐지 실행
        results = rule_engine.detect_all_rules(
            case["title"],
            case["description"], 
            case["post_count_30d"],
            case["account_age_days"]
        )
        
        # 결과 출력
        rule_hits = rule_engine.get_rule_hits_summary(results)
        rule_scores = rule_engine.calculate_rule_score(results)
        
        print(f"Rule Hits: {rule_hits}")
        print(f"Rule Scores: {json.dumps(rule_scores, indent=2)}")
        
    print("\n" + "=" * 60)
    print("Rule Engine Test Completed!")