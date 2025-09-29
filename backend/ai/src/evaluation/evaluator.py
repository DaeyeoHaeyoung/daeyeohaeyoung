#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
간단한 성능 평가기

이상탐지 서비스의 핵심 성능 지표를 측정합니다.
"""

import time
import pandas as pd
import numpy as np
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix
import sys
import os
from pathlib import Path
from typing import Dict, List, Any

# 프로젝트 경로 설정
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root))
sys.path.insert(0, str(project_root / "src"))

from src.core.dependencies import get_logger

logger = get_logger(__name__)


class PerformanceEvaluator:
    """성능 평가기"""

    def __init__(self):
        self.project_root = project_root
        self.data_path = self.project_root / "data" / "test.csv"
        self.results_dir = self.project_root / "evaluation_results"
        self.results_dir.mkdir(exist_ok=True)

    def load_test_data(self) -> pd.DataFrame:
        """테스트 데이터 로드"""
        logger.info(f"테스트 데이터 로드: {self.data_path}")

        if not self.data_path.exists():
            raise FileNotFoundError(f"테스트 데이터를 찾을 수 없습니다: {self.data_path}")

        df = pd.read_csv(self.data_path)
        logger.info(f"테스트 데이터 로드 완료: {len(df)}개 샘플")
        logger.info(f"클래스 분포: {df['label'].value_counts().to_dict()}")
        return df

    def create_request(self, row) -> 'AnomalyRequest':
        """데이터 행을 API 요청으로 변환"""
        from src.api.schemas import AnomalyRequest
        return AnomalyRequest(
            title=row['title'],
            description=row['description'],
            owner_post_count_30d=int(row['owner_post_count_30d']),
            owner_account_age_days=int(row['owner_account_age_days'])
        )

    def evaluate_performance(self) -> Dict[str, Any]:
        """성능 평가 실행"""
        logger.info("성능 평가 시작")

        # 1. 데이터 로드
        df = self.load_test_data()

        # 2. 이상탐지기 초기화
        logger.info("이상탐지기 초기화 중...")
        from src.services.detection.anomaly_detector import get_anomaly_detector
        detector = get_anomaly_detector()
        logger.info("초기화 완료")

        # 3. 성능 측정
        logger.info(f"{len(df)}개 샘플 처리 시작...")

        response_times = []
        predictions = []
        risk_scores = []
        true_labels = df['label'].tolist()

        start_time = time.time()

        for i, (_, row) in enumerate(df.iterrows()):
            if i % 10 == 0:
                logger.info(f"진행률: {i}/{len(df)} ({i/len(df)*100:.1f}%)")

            request = self.create_request(row)

            # 응답시간 측정
            req_start = time.time()
            try:
                result = detector.predict(request)
                response_time = time.time() - req_start

                response_times.append(response_time)
                # Enum을 문자열로 변환
                predictions.append(result.label.value if hasattr(result.label, 'value') else str(result.label))
                risk_scores.append(result.risk_score)

            except Exception as e:
                logger.error(f"에러 발생 (샘플 {i}): {e}")
                response_times.append(-1)
                predictions.append("error")
                risk_scores.append(0.0)

        total_time = time.time() - start_time

        # 4. 결과 분석
        results = self._analyze_results(
            df, response_times, predictions, risk_scores, true_labels, total_time
        )

        # 5. 결과 저장
        self._save_results(results, df, response_times, predictions, true_labels)

        logger.info("성능 평가 완료")
        return results

    def _analyze_results(self, df: pd.DataFrame, response_times: List[float],
                        predictions: List[str], risk_scores: List[float],
                        true_labels: List[str], total_time: float) -> Dict[str, Any]:
        """결과 분석"""

        # 응답시간 통계
        valid_times = [t for t in response_times if t > 0]
        error_count = len([t for t in response_times if t <= 0])

        performance_metrics = {
            'total_requests': len(df),
            'successful_requests': len(valid_times),
            'failed_requests': error_count,
            'success_rate': len(valid_times) / len(df),
            'avg_response_time': np.mean(valid_times) if valid_times else 0,
            'max_response_time': np.max(valid_times) if valid_times else 0,
            'min_response_time': np.min(valid_times) if valid_times else 0,
            'total_processing_time': total_time,
            'requests_per_second': len(valid_times) / total_time if total_time > 0 else 0
        }

        # 정확도 분석
        valid_predictions = [predictions[i] for i in range(len(predictions))
                           if response_times[i] > 0]
        valid_true_labels = [true_labels[i] for i in range(len(true_labels))
                           if response_times[i] > 0]

        accuracy_metrics = {}
        if valid_predictions:
            accuracy = accuracy_score(valid_true_labels, valid_predictions)
            precision, recall, f1, support = precision_recall_fscore_support(
                valid_true_labels, valid_predictions, average='macro', zero_division=0
            )

            accuracy_metrics = {
                'accuracy': accuracy,
                'precision_macro': precision,
                'recall_macro': recall,
                'f1_macro': f1
            }

            # 클래스별 분석
            labels = ['normal', 'ad', 'scam']
            precision_class, recall_class, f1_class, support_class = precision_recall_fscore_support(
                valid_true_labels, valid_predictions, labels=labels, zero_division=0
            )

            class_metrics = {}
            for i, label in enumerate(labels):
                class_metrics[label] = {
                    'precision': precision_class[i],
                    'recall': recall_class[i],
                    'f1_score': f1_class[i],
                    'support': support_class[i]
                }

            accuracy_metrics['class_metrics'] = class_metrics

            # 혼동 행렬
            cm = confusion_matrix(valid_true_labels, valid_predictions, labels=labels)
            accuracy_metrics['confusion_matrix'] = cm.tolist()

        # 위험점수 분석
        valid_risk_scores = [risk_scores[i] for i in range(len(risk_scores))
                           if response_times[i] > 0]

        risk_analysis = {}
        if valid_risk_scores:
            risk_analysis = {
                'avg_risk_score': np.mean(valid_risk_scores),
                'max_risk_score': np.max(valid_risk_scores),
                'min_risk_score': np.min(valid_risk_scores),
                'risk_score_std': np.std(valid_risk_scores)
            }

        return {
            'performance': performance_metrics,
            'accuracy': accuracy_metrics,
            'risk_analysis': risk_analysis,
            'raw_data': {
                'response_times': response_times,
                'predictions': predictions,
                'true_labels': true_labels,
                'risk_scores': risk_scores
            }
        }

    def _save_results(self, results: Dict[str, Any], df: pd.DataFrame,
                     response_times: List[float], predictions: List[str],
                     true_labels: List[str]):
        """결과 저장"""

        # 상세 결과 CSV
        results_df = pd.DataFrame({
            'id': df['id'] if 'id' in df.columns else range(len(df)),
            'title': df['title'],
            'true_label': true_labels,
            'predicted_label': predictions,
            'response_time': response_times,
            'risk_score': results['raw_data']['risk_scores']
        })
        results_df.to_csv(self.results_dir / "detailed_results.csv", index=False)

        # 성능 요약 CSV
        perf_summary = pd.DataFrame([results['performance']])
        perf_summary.to_csv(self.results_dir / "performance_summary.csv", index=False)

        # 정확도 요약 CSV
        if results['accuracy']:
            acc_summary = pd.DataFrame([{
                k: v for k, v in results['accuracy'].items()
                if k not in ['class_metrics', 'confusion_matrix']
            }])
            acc_summary.to_csv(self.results_dir / "accuracy_summary.csv", index=False)

        logger.info(f"결과 저장 완료: {self.results_dir}")

    def generate_report(self, results: Dict[str, Any]) -> str:
        """성능 평가 리포트 생성"""
        perf = results['performance']
        acc = results['accuracy']
        risk = results['risk_analysis']

        report = f"""
# 이상탐지 서비스 성능 평가 리포트

## 📊 성능 요약
- **총 요청**: {perf['total_requests']:,}개
- **성공률**: {perf['success_rate']*100:.1f}%
- **평균 응답시간**: {perf['avg_response_time']:.3f}초
- **최대 응답시간**: {perf['max_response_time']:.3f}초
- **처리량 (RPS)**: {perf['requests_per_second']:.1f}

## 🎯 정확도 성능
"""

        if acc:
            report += f"""- **전체 정확도**: {acc['accuracy']:.3f}
- **평균 정밀도**: {acc['precision_macro']:.3f}
- **평균 재현율**: {acc['recall_macro']:.3f}
- **평균 F1-Score**: {acc['f1_macro']:.3f}

### 클래스별 성능
"""
            if 'class_metrics' in acc:
                for label, metrics in acc['class_metrics'].items():
                    report += f"- **{label}**: P={metrics['precision']:.3f}, R={metrics['recall']:.3f}, F1={metrics['f1_score']:.3f}\n"

            report += "\n### 혼동 행렬\n"
            if 'confusion_matrix' in acc:
                cm = acc['confusion_matrix']
                labels = ['normal', 'ad', 'scam']
                report += "```\n"
                report += "        " + "  ".join(f"{l:>6}" for l in labels) + "\n"
                for i, label in enumerate(labels):
                    report += f"{label:>6}  " + "  ".join(f"{cm[i][j]:>6}" for j in range(len(labels))) + "\n"
                report += "```\n"

        if risk:
            report += f"""
## 📈 위험점수 분석
- **평균 위험점수**: {risk['avg_risk_score']:.3f}
- **최대 위험점수**: {risk['max_risk_score']:.3f}
- **최소 위험점수**: {risk['min_risk_score']:.3f}
- **표준편차**: {risk['risk_score_std']:.3f}
"""

        report += f"""
## 💡 권장사항
"""
        recommendations = []

        if perf['avg_response_time'] > 2.0:
            recommendations.append("- ⚠️ 평균 응답시간이 2초를 초과합니다. 성능 최적화를 고려해보세요.")

        if perf['success_rate'] < 0.95:
            recommendations.append("- 🚨 성공률이 95% 미만입니다. 에러 원인을 확인해보세요.")

        if acc and acc['accuracy'] < 0.85:
            recommendations.append("- 📈 정확도가 85% 미만입니다. 모델 개선을 고려해보세요.")

        if not recommendations:
            recommendations.append("- ✅ 현재 성능이 양호합니다.")

        report += "\n".join(recommendations)

        report += f"""

---
*리포트 생성 시간: {pd.Timestamp.now().strftime('%Y-%m-%d %H:%M:%S')}*
"""

        # 리포트 파일 저장
        report_path = self.results_dir / "performance_report.md"
        with open(report_path, 'w', encoding='utf-8') as f:
            f.write(report)

        logger.info(f"성능 리포트 생성: {report_path}")
        return report

    def print_summary(self, results: Dict[str, Any]):
        """결과 요약 출력"""
        print("\n" + "=" * 60)
        print("📊 이상탐지 서비스 성능 평가 결과")
        print("=" * 60)

        perf = results['performance']
        print(f"\n⚡ 응답 성능:")
        print(f"  • 총 요청: {perf['total_requests']:,}개")
        print(f"  • 성공률: {perf['success_rate']*100:.1f}%")
        print(f"  • 평균 응답시간: {perf['avg_response_time']:.3f}초")
        print(f"  • 처리량 (RPS): {perf['requests_per_second']:.1f}")

        if results['accuracy']:
            acc = results['accuracy']
            print(f"\n🎯 정확도 성능:")
            print(f"  • 전체 정확도: {acc['accuracy']:.3f}")
            print(f"  • 평균 F1-Score: {acc['f1_macro']:.3f}")

        if results['risk_analysis']:
            risk = results['risk_analysis']
            print(f"\n📈 위험점수:")
            print(f"  • 평균: {risk['avg_risk_score']:.3f}")

        print(f"\n📁 상세 결과: {self.results_dir}")
        print("=" * 60)


def main():
    """메인 실행 함수"""
    evaluator = PerformanceEvaluator()

    try:
        print("🚀 이상탐지 서비스 성능 평가 시작")
        results = evaluator.evaluate_performance()

        # 요약 출력
        evaluator.print_summary(results)

        # 리포트 생성
        evaluator.generate_report(results)

        print("\n✅ 성능 평가 완료!")

    except Exception as e:
        print(f"❌ 오류 발생: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()