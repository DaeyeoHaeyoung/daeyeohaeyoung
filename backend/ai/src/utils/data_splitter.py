import json
import random
from pathlib import Path
import pandas as pd

def split_data(input_dir: str = "data/raw", output_dir: str = "data", train_size: int = 100, val_size: int = 25, test_size: int = 25):
    """
    각 라벨별로 train/val/test 분할 (100/25/25)
    """
    input_path = Path(input_dir)
    output_path = Path(output_dir)
    
    # 출력 디렉토리 생성
    (output_path / "train").mkdir(parents=True, exist_ok=True)
    (output_path / "val").mkdir(parents=True, exist_ok=True)
    (output_path / "test").mkdir(parents=True, exist_ok=True)
    
    # 각 라벨별 파일 처리
    label_files = {
        'ad': 'ad_data.jsonl',
        'normal': 'nomal_data.jsonl',  # 파일명 그대로 사용
        'scam': 'scam_data.jsonl'
    }
    
    all_train_data = []
    all_val_data = []
    all_test_data = []
    
    for label, filename in label_files.items():
        print(f"Processing {label} data...")
        
        # 데이터 로드
        data = []
        with open(input_path / filename, 'r', encoding='utf-8') as f:
            for line in f:
                data.append(json.loads(line.strip()))
        
        # 데이터 섞기
        random.shuffle(data)
        
        # 분할
        train_data = data[:train_size]
        val_data = data[train_size:train_size + val_size]
        test_data = data[train_size + val_size:train_size + val_size + test_size]
        
        all_train_data.extend(train_data)
        all_val_data.extend(val_data)
        all_test_data.extend(test_data)
        
        print(f"  {label}: train={len(train_data)}, val={len(val_data)}, test={len(test_data)}")
    
    # 각 분할 데이터를 섞기
    random.shuffle(all_train_data)
    random.shuffle(all_val_data)
    random.shuffle(all_test_data)
    
    # 저장
    def save_data(data, split_name):
        # JSONL 형태로 저장
        with open(output_path / f"{split_name}.jsonl", 'w', encoding='utf-8') as f:
            for item in data:
                f.write(json.dumps(item, ensure_ascii=False) + '\n')
        
        # CSV 형태로도 저장 (분석용)
        df_data = []
        for item in data:
            df_data.append({
                'id': item['id'],
                'title': item['title'],
                'description': item['description'],
                'owner_post_count_30d': item['owner_post_count_30d'],
                'owner_account_age_days': item['owner_account_age_days'],
                'label': item['label']
            })
        
        df = pd.DataFrame(df_data)
        df.to_csv(output_path / f"{split_name}.csv", index=False, encoding='utf-8')
        
        print(f"Saved {split_name}: {len(data)} samples")
    
    save_data(all_train_data, 'train')
    save_data(all_val_data, 'val')
    save_data(all_test_data, 'test')
    
    # 통계 출력
    print(f"\n=== 분할 완료 ===")
    print(f"Train: {len(all_train_data)} samples")
    print(f"Val: {len(all_val_data)} samples")
    print(f"Test: {len(all_test_data)} samples")
    print(f"Total: {len(all_train_data) + len(all_val_data) + len(all_test_data)} samples")

if __name__ == "__main__":
    # 시드 고정
    random.seed(42)
    split_data()