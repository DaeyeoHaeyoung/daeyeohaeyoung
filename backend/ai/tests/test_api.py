# -*- coding: utf-8 -*-
"""
API Integration Test

Test the refactored anomaly detection API.
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

import requests
import json

def test_api():
    """Test the anomaly detection API"""
    
    base_url = "http://localhost:8000/api/v1"
    
    # Test data
    test_requests = [
        {
            "name": "High-risk scam",
            "data": {
                "title": "아이폰 15 초특가 선입금 필수",
                "description": "선입금 후 택배 발송합니다. 오픈챗으로 연락주세요. 외부링크: bit.ly/example",
                "owner_post_count_30d": 30,
                "owner_account_age_days": 5
            }
        },
        {
            "name": "Medium-risk ad",
            "data": {
                "title": "[광고] 렌탈 서비스 할인 이벤트",
                "description": "9월 한정 최대 50% 할인 이벤트!!! 지금 바로 신청하세요!!!",
                "owner_post_count_30d": 15,
                "owner_account_age_days": 45
            }
        },
        {
            "name": "Low-risk normal",
            "data": {
                "title": "중고 자전거 대여",
                "description": "시내 근처에서 하루 5000원에 자전거 대여 가능합니다. 안전장비 포함.",
                "owner_post_count_30d": 3,
                "owner_account_age_days": 200
            }
        }
    ]
    
    print("=" * 80)
    print("리팩토링된 API 테스트")
    print("=" * 80)
    
    # Health check
    try:
        response = requests.get(f"{base_url}/health")
        print(f"Health check: {response.status_code}")
        if response.status_code == 200:
            health_data = response.json()
            print(f"Service status: {health_data['status']}")
            print(f"Model loaded: {health_data['model_loaded']}")
        print()
    except Exception as e:
        print(f"Health check failed: {e}")
        return
    
    # Test anomaly detection
    for i, test_case in enumerate(test_requests, 1):
        print(f"[Test {i}] {test_case['name']}")
        print(f"Title: {test_case['data']['title']}")
        
        try:
            response = requests.post(
                f"{base_url}/detect",
                json=test_case['data'],
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                result = response.json()
                print(f"SUCCESS - Label: {result['label']}")
                print(f"   Risk Score: {result['risk_score']:.4f} ({result['risk_level']})")
                print(f"   Action: {result['action_suggestion']}")
                print(f"   Confidence: {result['confidence']:.4f}")
                print(f"   Processing Time: {result['processing_time_ms']:.1f}ms")
                print(f"   Rules Hit: {len(result['reasons']['rule_hits'])}")
            else:
                print(f"FAILED - Status: {response.status_code}")
                print(f"   Error: {response.text}")
                
        except Exception as e:
            print(f"EXCEPTION: {e}")
        
        print()
    
    print("=" * 80)
    print("API 테스트 완료!")

if __name__ == "__main__":
    test_api()