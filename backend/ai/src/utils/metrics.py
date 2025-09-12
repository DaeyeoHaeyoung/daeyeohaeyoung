import numpy as np
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix
import matplotlib.pyplot as plt
import seaborn as sns
from typing import Dict, List, Tuple

def compute_metrics(predictions: List[int], labels: List[int], label_names: List[str] = None) -> Dict:
    """
    분류 메트릭 계산
    
    Args:
        predictions: 예측 라벨 리스트
        labels: 실제 라벨 리스트  
        label_names: 라벨 이름 리스트
    
    Returns:
        메트릭 딕셔너리
    """
    if label_names is None:
        label_names = ['normal', 'ad', 'scam']
    
    # 기본 메트릭
    accuracy = accuracy_score(labels, predictions)
    precision, recall, f1, support = precision_recall_fscore_support(
        labels, predictions, average=None, zero_division=0
    )
    
    # 매크로/가중 평균
    precision_macro, recall_macro, f1_macro, _ = precision_recall_fscore_support(
        labels, predictions, average='macro', zero_division=0
    )
    precision_weighted, recall_weighted, f1_weighted, _ = precision_recall_fscore_support(
        labels, predictions, average='weighted', zero_division=0
    )
    
    # 혼동 행렬
    cm = confusion_matrix(labels, predictions)
    
    metrics = {
        'accuracy': accuracy,
        'precision_macro': precision_macro,
        'recall_macro': recall_macro,
        'f1_macro': f1_macro,
        'precision_weighted': precision_weighted,
        'recall_weighted': recall_weighted,
        'f1_weighted': f1_weighted,
        'confusion_matrix': cm.tolist(),
    }
    
    # 클래스별 메트릭
    for i, label_name in enumerate(label_names):
        metrics[f'precision_{label_name}'] = precision[i] if i < len(precision) else 0
        metrics[f'recall_{label_name}'] = recall[i] if i < len(recall) else 0
        metrics[f'f1_{label_name}'] = f1[i] if i < len(f1) else 0
        metrics[f'support_{label_name}'] = support[i] if i < len(support) else 0
    
    return metrics

def plot_confusion_matrix(
    y_true: List[int], 
    y_pred: List[int], 
    class_names: List[str] = None,
    title: str = "Confusion Matrix",
    figsize: Tuple[int, int] = (8, 6),
    save_path: str = None
):
    """
    혼동 행렬 시각화
    
    Args:
        y_true: 실제 라벨
        y_pred: 예측 라벨
        class_names: 클래스 이름 리스트
        title: 그래프 제목
        figsize: 그래프 크기
        save_path: 저장 경로
    """
    if class_names is None:
        class_names = ['Normal', 'Ad', 'Scam']
    
    # 혼동 행렬 계산
    cm = confusion_matrix(y_true, y_pred)
    
    # 정규화된 혼동 행렬
    cm_normalized = cm.astype('float') / cm.sum(axis=1)[:, np.newaxis]
    
    # 플롯 생성
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(figsize[0]*2, figsize[1]))
    
    # 원본 혼동 행렬
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', 
                xticklabels=class_names, yticklabels=class_names, ax=ax1)
    ax1.set_title(f'{title} (Counts)')
    ax1.set_ylabel('True Label')
    ax1.set_xlabel('Predicted Label')
    
    # 정규화된 혼동 행렬
    sns.heatmap(cm_normalized, annot=True, fmt='.2f', cmap='Blues',
                xticklabels=class_names, yticklabels=class_names, ax=ax2)
    ax2.set_title(f'{title} (Normalized)')
    ax2.set_ylabel('True Label')
    ax2.set_xlabel('Predicted Label')
    
    plt.tight_layout()
    
    if save_path:
        plt.savefig(save_path, dpi=300, bbox_inches='tight')
    
    return fig

def plot_metrics_comparison(
    metrics_dict: Dict[str, Dict], 
    metric_names: List[str] = None,
    title: str = "Metrics Comparison",
    figsize: Tuple[int, int] = (12, 8),
    save_path: str = None
):
    """
    여러 모델/실험의 메트릭 비교 시각화
    
    Args:
        metrics_dict: {실험명: 메트릭딕셔너리} 형태
        metric_names: 비교할 메트릭 이름 리스트
        title: 그래프 제목
        figsize: 그래프 크기
        save_path: 저장 경로
    """
    if metric_names is None:
        metric_names = ['accuracy', 'f1_macro', 'precision_macro', 'recall_macro']
    
    # 데이터 준비
    experiments = list(metrics_dict.keys())
    n_metrics = len(metric_names)
    
    fig, axes = plt.subplots(2, 2, figsize=figsize)
    axes = axes.flatten()
    
    for i, metric_name in enumerate(metric_names):
        values = [metrics_dict[exp].get(metric_name, 0) for exp in experiments]
        
        ax = axes[i]
        bars = ax.bar(experiments, values, alpha=0.7)
        ax.set_title(f'{metric_name.replace("_", " ").title()}')
        ax.set_ylim(0, 1)
        
        # 값 표시
        for bar, value in zip(bars, values):
            ax.text(bar.get_x() + bar.get_width()/2., bar.get_height() + 0.01,
                   f'{value:.3f}', ha='center', va='bottom')
    
    plt.suptitle(title)
    plt.tight_layout()
    
    if save_path:
        plt.savefig(save_path, dpi=300, bbox_inches='tight')
    
    return fig

def analyze_classification_errors(
    y_true: List[int], 
    y_pred: List[int], 
    texts: List[str] = None,
    class_names: List[str] = None,
    n_samples: int = 5
) -> Dict:
    """
    분류 오류 분석
    
    Args:
        y_true: 실제 라벨
        y_pred: 예측 라벨
        texts: 텍스트 데이터 (선택적)
        class_names: 클래스 이름
        n_samples: 각 오류 타입별 샘플 개수
    
    Returns:
        오류 분석 결과
    """
    if class_names is None:
        class_names = ['normal', 'ad', 'scam']
    
    # 오분류 인덱스 찾기
    misclassified_indices = np.where(np.array(y_true) != np.array(y_pred))[0]
    
    error_analysis = {
        'total_errors': len(misclassified_indices),
        'error_rate': len(misclassified_indices) / len(y_true),
        'error_types': {}
    }
    
    # 오류 타입별 분석
    for true_label in range(len(class_names)):
        for pred_label in range(len(class_names)):
            if true_label == pred_label:
                continue
            
            # 특정 오류 타입의 인덱스 찾기
            error_indices = [
                i for i in misclassified_indices 
                if y_true[i] == true_label and y_pred[i] == pred_label
            ]
            
            if error_indices:
                error_type = f"{class_names[true_label]}_to_{class_names[pred_label]}"
                error_info = {
                    'count': len(error_indices),
                    'indices': error_indices[:n_samples]  # 처음 n개만 저장
                }
                
                # 텍스트 정보가 있다면 추가
                if texts:
                    error_info['sample_texts'] = [
                        texts[i] for i in error_indices[:n_samples]
                    ]
                
                error_analysis['error_types'][error_type] = error_info
    
    return error_analysis

# 테스트 코드
if __name__ == "__main__":
    # 더미 데이터로 테스트
    np.random.seed(42)
    
    y_true = np.random.randint(0, 3, 100)
    y_pred = np.random.randint(0, 3, 100)
    
    # 메트릭 계산 테스트
    metrics = compute_metrics(y_true.tolist(), y_pred.tolist())
    print("Metrics:")
    for key, value in metrics.items():
        if isinstance(value, float):
            print(f"  {key}: {value:.4f}")
    
    # 혼동 행렬 시각화 테스트
    fig = plot_confusion_matrix(y_true, y_pred)
    plt.show()
    
    print("Metrics computation test completed!")