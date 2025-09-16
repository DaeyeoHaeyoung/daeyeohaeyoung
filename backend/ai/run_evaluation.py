#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
성능 평가 실행 스크립트

이상탐지 서비스의 성능을 평가하고 보고서를 생성합니다.
"""

import sys
from pathlib import Path

# 프로젝트 경로 설정
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))
sys.path.insert(0, str(project_root / "src"))

def main():
    """메인 실행 함수"""
    print("=" * 60)
    print("🚀 이상탐지 서비스 성능 평가")
    print("=" * 60)

    try:
        # 성능 평가기 실행
        from src.evaluation.evaluator import PerformanceEvaluator

        evaluator = PerformanceEvaluator()
        results = evaluator.evaluate_performance()

        # 요약 출력
        evaluator.print_summary(results)

        # 리포트 생성
        evaluator.generate_report(results)

        print("\n✅ 성능 평가 완료!")
        print(f"📁 결과 확인: {evaluator.results_dir}")
        print("📄 리포트: evaluation_results/performance_report.md")

    except ImportError as e:
        print(f"❌ 모듈 import 오류: {e}")
        print("필요한 패키지가 설치되어 있는지 확인하세요:")
        print("  pip install scikit-learn pandas numpy")
        sys.exit(1)

    except Exception as e:
        print(f"❌ 성능 평가 실행 중 오류: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()