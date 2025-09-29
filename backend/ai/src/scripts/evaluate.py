#!/usr/bin/env python3
"""
모델 평가 스크립트
학습된 최고 성능 모델을 사용해서 테스트 데이터에 대한 성능을 평가합니다.
"""

import os
import sys
import torch
import yaml
import pandas as pd
import json
import numpy as np
from pathlib import Path
from transformers import AutoTokenizer
from torch.utils.data import DataLoader
import matplotlib.pyplot as plt

# 프로젝트 루트 경로 추가
project_root = Path(__file__).parent.parent.parent
sys.path.append(str(project_root))

from src.models.hybrid_model import HybridAnomalyDetector, create_model
from src.training.dataset import AnomalyDataset
from src.utils.metrics import compute_metrics, plot_confusion_matrix, analyze_classification_errors

class ModelEvaluator:
    def __init__(self, config_path: str = "configs/training_config.yaml"):
        """평가기 초기화"""
        
        # 설정 로드
        with open(config_path, 'r', encoding='utf-8') as f:
            self.config = yaml.safe_load(f)
        
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        print(f"Using device: {self.device}")
        
        # 토크나이저 초기화
        self.tokenizer = AutoTokenizer.from_pretrained(
            self.config['model']['base_model']
        )
        
        # 클래스 정보
        self.label_mapping = self.config['data']['label_mapping']
        self.class_names = list(self.label_mapping.keys())
        self.num_classes = len(self.class_names)
        
        print(f"Class names: {self.class_names}")
        print(f"Label mapping: {self.label_mapping}")
        
    def load_best_model(self, model_path: str = None):
        """최고 성능 모델 로드"""
        
        if model_path is None:
            # 최고 F1 스코어를 가진 모델 찾기
            best_models = list(Path("data/models").glob("**/best_model_f1_*.pt"))
            if not best_models:
                # 기본 경로 시도
                model_path = "data/models/best_model.pt"
            else:
                # F1 스코어가 가장 높은 모델 선택
                f1_scores = []
                for model_file in best_models:
                    f1_str = model_file.stem.split('_f1_')[-1]
                    f1_scores.append(float(f1_str))
                
                best_idx = f1_scores.index(max(f1_scores))
                model_path = str(best_models[best_idx])
                
        print(f"Loading model from: {model_path}")
        
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Model file not found: {model_path}")
        
        # 모델 생성
        self.model = create_model(self.config)
        
        # 체크포인트 로드
        checkpoint = torch.load(model_path, map_location=self.device, weights_only=False)
        
        if 'model_state_dict' in checkpoint:
            self.model.load_state_dict(checkpoint['model_state_dict'])
            print(f"Model loaded successfully!")
            if 'metrics' in checkpoint:
                print(f"Training metrics: {checkpoint['metrics']}")
        else:
            self.model.load_state_dict(checkpoint)
            print("Model loaded (direct state dict)")
        
        self.model.to(self.device)
        self.model.eval()
        
    def load_test_data(self, test_path: str = None):
        """테스트 데이터 로드"""
        
        if test_path is None:
            test_path = self.config['data']['test_path']
        
        print(f"Loading test data from: {test_path}")
        
        if test_path.endswith('.csv'):
            # CSV를 JSONL로 변환
            df = pd.read_csv(test_path)
            temp_jsonl_path = "temp_test.jsonl"
            
            with open(temp_jsonl_path, 'w', encoding='utf-8') as f:
                for _, row in df.iterrows():
                    item = {
                        'id': int(row['id']),
                        'title': str(row['title']),
                        'description': str(row['description']),
                        'owner_post_count_30d': int(row['owner_post_count_30d']),
                        'owner_account_age_days': int(row['owner_account_age_days']),
                        'label': str(row['label'])
                    }
                    f.write(json.dumps(item, ensure_ascii=False) + '\n')
            
            test_path = temp_jsonl_path
        
        # 학습된 스케일러 로드 필요
        # train 데이터셋을 임시로 로드해서 스케일러 얻기
        train_path = self.config['data']['train_path']
        temp_train_dataset = AnomalyDataset(
            data_path=train_path,
            tokenizer=self.tokenizer,
            max_length=self.config['model']['max_length'],
            label_mapping=self.label_mapping
        )
        
        # 테스트 데이터셋 생성 (학습된 스케일러 사용)
        self.test_dataset = AnomalyDataset(
            data_path=test_path,
            tokenizer=self.tokenizer,
            max_length=self.config['model']['max_length'],
            scaler=temp_train_dataset.get_scaler(),  # 학습된 스케일러 사용
            label_mapping=self.label_mapping
        )
        
        # 데이터로더 생성
        self.test_loader = DataLoader(
            self.test_dataset,
            batch_size=32,  # 평가시에는 더 큰 배치 사용 가능
            shuffle=False,
            num_workers=2,
            pin_memory=True
        )
        
        # 임시 파일 정리
        if test_path == "temp_test.jsonl" and os.path.exists("temp_test.jsonl"):
            os.remove("temp_test.jsonl")
        
        return len(self.test_dataset)
    
    def evaluate(self):
        """모델 평가 수행"""
        
        print("Starting evaluation...")
        
        all_predictions = []
        all_labels = []
        all_probabilities = []
        
        self.model.eval()
        with torch.no_grad():
            for batch_idx, batch in enumerate(self.test_loader):
                if batch_idx % 10 == 0:
                    print(f"Processing batch {batch_idx + 1}/{len(self.test_loader)}")
                
                # GPU로 데이터 이동
                input_ids = batch['input_ids'].to(self.device)
                attention_mask = batch['attention_mask'].to(self.device)
                metadata = batch['metadata'].to(self.device)
                labels = batch['labels']
                
                # 예측 수행
                logits = self.model(input_ids, attention_mask, metadata)
                probabilities = torch.softmax(logits, dim=-1)
                predictions = torch.argmax(probabilities, dim=-1)
                
                # 결과 저장
                all_predictions.extend(predictions.cpu().numpy())
                all_labels.extend(labels.numpy())
                all_probabilities.extend(probabilities.cpu().numpy())
        
        print("Evaluation completed!")
        
        # 결과 저장
        self.predictions = all_predictions
        self.labels = all_labels
        self.probabilities = all_probabilities
        
        return all_predictions, all_labels, all_probabilities
    
    def compute_detailed_metrics(self):
        """상세 메트릭 계산"""
        
        print("\nComputing detailed metrics...")
        
        # 기본 메트릭 계산
        metrics = compute_metrics(
            self.predictions, 
            self.labels, 
            self.class_names
        )
        
        return metrics
    
    def generate_report(self, save_dir: str = "evaluation_results"):
        """평가 보고서 생성"""
        
        os.makedirs(save_dir, exist_ok=True)
        
        # 1. 메트릭 계산
        metrics = self.compute_detailed_metrics()
        
        # 2. 혼동 행렬 시각화
        print("Generating confusion matrix...")
        fig_cm = plot_confusion_matrix(
            self.labels,
            self.predictions,
            class_names=[name.capitalize() for name in self.class_names],
            title="Test Set Confusion Matrix"
        )
        fig_cm.savefig(f"{save_dir}/confusion_matrix.png", dpi=300, bbox_inches='tight')
        plt.close(fig_cm)
        
        # 3. 오류 분석
        print("Analyzing classification errors...")
        error_analysis = analyze_classification_errors(
            self.labels,
            self.predictions,
            texts=None,  # 텍스트는 별도로 추가 가능
            class_names=self.class_names,
            n_samples=10
        )
        
        # 4. 결과 텍스트 보고서 생성
        report_lines = []
        report_lines.append("=" * 60)
        report_lines.append("MODEL EVALUATION REPORT")
        report_lines.append("=" * 60)
        report_lines.append("")
        
        # 기본 정보
        report_lines.append("DATASET INFORMATION")
        report_lines.append("-" * 30)
        report_lines.append(f"Total test samples: {len(self.labels)}")
        
        # 클래스 분포
        from collections import Counter
        label_counts = Counter(self.labels)
        for i, class_name in enumerate(self.class_names):
            count = label_counts.get(i, 0)
            percentage = (count / len(self.labels)) * 100
            report_lines.append(f"{class_name.capitalize()}: {count} ({percentage:.1f}%)")
        report_lines.append("")
        
        # 전체 성능
        report_lines.append("OVERALL PERFORMANCE")
        report_lines.append("-" * 30)
        report_lines.append(f"Accuracy: {metrics['accuracy']:.4f}")
        report_lines.append(f"Macro F1-Score: {metrics['f1_macro']:.4f}")
        report_lines.append(f"Weighted F1-Score: {metrics['f1_weighted']:.4f}")
        report_lines.append(f"Macro Precision: {metrics['precision_macro']:.4f}")
        report_lines.append(f"Macro Recall: {metrics['recall_macro']:.4f}")
        report_lines.append("")
        
        # 클래스별 성능
        report_lines.append("CLASS-WISE PERFORMANCE")
        report_lines.append("-" * 30)
        for class_name in self.class_names:
            report_lines.append(f"{class_name.upper()}:")
            report_lines.append(f"  Precision: {metrics[f'precision_{class_name}']:.4f}")
            report_lines.append(f"  Recall: {metrics[f'recall_{class_name}']:.4f}")
            report_lines.append(f"  F1-Score: {metrics[f'f1_{class_name}']:.4f}")
            report_lines.append(f"  Support: {int(metrics[f'support_{class_name}'])}")
            report_lines.append("")
        
        # 오류 분석
        report_lines.append("ERROR ANALYSIS")
        report_lines.append("-" * 30)
        report_lines.append(f"Total misclassifications: {error_analysis['total_errors']}")
        report_lines.append(f"Error rate: {error_analysis['error_rate']:.4f} ({error_analysis['error_rate']*100:.2f}%)")
        report_lines.append("")
        
        if error_analysis['error_types']:
            report_lines.append("Error breakdown:")
            for error_type, error_info in error_analysis['error_types'].items():
                count = error_info['count']
                percentage = (count / error_analysis['total_errors']) * 100
                report_lines.append(f"  {error_type}: {count} ({percentage:.1f}% of errors)")
        
        report_lines.append("")
        report_lines.append("=" * 60)
        
        # 보고서 저장
        report_text = "\n".join(report_lines)
        
        with open(f"{save_dir}/evaluation_report.txt", 'w', encoding='utf-8') as f:
            f.write(report_text)
        
        # NumPy 타입을 Python 기본 타입으로 변환
        def convert_numpy_types(obj):
            if isinstance(obj, np.integer):
                return int(obj)
            elif isinstance(obj, np.floating):
                return float(obj)
            elif isinstance(obj, np.ndarray):
                return obj.tolist()
            elif isinstance(obj, dict):
                return {key: convert_numpy_types(value) for key, value in obj.items()}
            elif isinstance(obj, list):
                return [convert_numpy_types(item) for item in obj]
            return obj
        
        metrics_serializable = convert_numpy_types(metrics)
        
        # 메트릭 JSON 저장
        with open(f"{save_dir}/metrics.json", 'w', encoding='utf-8') as f:
            json.dump(metrics_serializable, f, indent=2, ensure_ascii=False)
        
        # 상세 결과 CSV 저장
        results_df = pd.DataFrame({
            'true_label': [self.class_names[label] for label in self.labels],
            'predicted_label': [self.class_names[pred] for pred in self.predictions],
            'true_label_id': self.labels,
            'predicted_label_id': self.predictions,
            'correct': [true == pred for true, pred in zip(self.labels, self.predictions)]
        })
        
        # 확률 정보 추가
        for i, class_name in enumerate(self.class_names):
            results_df[f'prob_{class_name}'] = [prob[i] for prob in self.probabilities]
        
        results_df.to_csv(f"{save_dir}/detailed_results.csv", index=False, encoding='utf-8-sig')
        
        print(f"\nEvaluation results saved to: {save_dir}/")
        print(f"Files generated:")
        print(f"  - evaluation_report.txt: Human-readable report")
        print(f"  - metrics.json: Detailed metrics")
        print(f"  - confusion_matrix.png: Confusion matrix visualization")
        print(f"  - detailed_results.csv: Per-sample results")
        
        # 콘솔에 주요 결과 출력
        print("\n" + "="*60)
        print("MAIN RESULTS")
        print("="*60)
        print(f"Accuracy: {metrics['accuracy']:.4f}")
        print(f"Macro F1-Score: {metrics['f1_macro']:.4f}")
        print(f"Weighted F1-Score: {metrics['f1_weighted']:.4f}")
        print("")
        print("Class-wise F1 Scores:")
        for class_name in self.class_names:
            f1_score = metrics[f'f1_{class_name}']
            print(f"  {class_name.capitalize()}: {f1_score:.4f}")
        print("="*60)
        
        return metrics

def main():
    """메인 실행 함수"""
    
    print("Starting Model Evaluation")
    print("="*60)
    
    # 평가기 초기화
    evaluator = ModelEvaluator()
    
    # 모델 로드
    evaluator.load_best_model()
    
    # 테스트 데이터 로드
    evaluator.load_test_data()
    
    # 평가 수행
    predictions, labels, probabilities = evaluator.evaluate()
    
    # 상세 보고서 생성
    metrics = evaluator.generate_report()
    
    print("\nEvaluation completed successfully!")

if __name__ == "__main__":
    main()