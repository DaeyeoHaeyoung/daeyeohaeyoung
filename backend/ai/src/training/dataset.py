import json
import torch
from torch.utils.data import Dataset
from transformers import AutoTokenizer
from sklearn.preprocessing import StandardScaler
import pandas as pd
import numpy as np
from typing import List, Dict, Any

class AnomalyDataset(Dataset):
    def __init__(
        self, 
        data_path: str, 
        tokenizer: AutoTokenizer, 
        max_length: int = 256,
        scaler: StandardScaler = None,
        label_mapping: Dict[str, int] = None
    ):
        """
        이상탐지 데이터셋 클래스
        
        Args:
            data_path: JSONL 형태의 데이터 파일 경로
            tokenizer: 사전훈련된 토크나이저
            max_length: 토큰 최대 길이
            scaler: 메타데이터 정규화를 위한 스케일러
            label_mapping: 라벨-인덱스 매핑
        """
        self.tokenizer = tokenizer
        self.max_length = max_length
        self.label_mapping = label_mapping or {"normal": 0, "ad": 1, "scam": 2}
        
        # 데이터 로드
        self.data = self._load_data(data_path)
        
        # 메타데이터 전처리
        self.scaler = scaler
        if self.scaler is None:
            self.scaler = StandardScaler()
            metadata_features = np.array([
                [item['owner_post_count_30d'], item['owner_account_age_days']] 
                for item in self.data
            ])
            self.scaler.fit(metadata_features)
        
        print(f"Loaded {len(self.data)} samples from {data_path}")
        self._print_label_distribution()
    
    def _load_data(self, data_path: str) -> List[Dict[str, Any]]:
        """JSONL 파일에서 데이터 로드"""
        data = []
        with open(data_path, 'r', encoding='utf-8') as f:
            for line in f:
                data.append(json.loads(line.strip()))
        return data
    
    def _print_label_distribution(self):
        """라벨 분포 출력"""
        label_counts = {}
        for item in self.data:
            label = item['label']
            label_counts[label] = label_counts.get(label, 0) + 1
        
        print("Label distribution:")
        for label, count in label_counts.items():
            print(f"  {label}: {count} ({count/len(self.data)*100:.1f}%)")
    
    def __len__(self):
        return len(self.data)
    
    def __getitem__(self, idx):
        item = self.data[idx]
        
        # 1. 텍스트 전처리
        title = item['title']
        description = item['description']
        text = f"{title} [SEP] {description}"
        
        # 2. 토크나이징
        encoding = self.tokenizer(
            text,
            max_length=self.max_length,
            padding='max_length',
            truncation=True,
            return_tensors='pt'
        )
        
        # 3. 메타데이터 정규화
        metadata = np.array([
            item['owner_post_count_30d'], 
            item['owner_account_age_days']
        ]).reshape(1, -1)
        metadata_normalized = self.scaler.transform(metadata).flatten()
        
        # 4. 라벨 변환
        label = self.label_mapping[item['label']]
        
        return {
            'input_ids': encoding['input_ids'].squeeze(0),
            'attention_mask': encoding['attention_mask'].squeeze(0),
            'metadata': torch.tensor(metadata_normalized, dtype=torch.float32),
            'labels': torch.tensor(label, dtype=torch.long),
            'text': text,  # 디버깅용
            'original_label': item['label']  # 디버깅용
        }
    
    def get_scaler(self):
        """학습된 스케일러 반환"""
        return self.scaler

def create_dataloaders(config):
    """데이터 로더 생성 함수"""
    from torch.utils.data import DataLoader
    
    # 토크나이저 로드
    tokenizer = AutoTokenizer.from_pretrained(config['model']['base_model'])
    
    # 데이터셋 생성
    train_dataset = AnomalyDataset(
        data_path=config['data']['train_path'],
        tokenizer=tokenizer,
        max_length=config['model']['max_length'],
        label_mapping=config['data']['label_mapping']
    )
    
    val_dataset = AnomalyDataset(
        data_path=config['data']['val_path'],
        tokenizer=tokenizer,
        max_length=config['model']['max_length'],
        scaler=train_dataset.get_scaler(),  # 동일한 스케일러 사용
        label_mapping=config['data']['label_mapping']
    )
    
    test_dataset = AnomalyDataset(
        data_path=config['data']['test_path'],
        tokenizer=tokenizer,
        max_length=config['model']['max_length'],
        scaler=train_dataset.get_scaler(),  # 동일한 스케일러 사용
        label_mapping=config['data']['label_mapping']
    )
    
    # 데이터 로더 생성
    train_loader = DataLoader(
        train_dataset,
        batch_size=config['training']['batch_size'],
        shuffle=True,
        num_workers=config['memory_optimization']['dataloader_num_workers'],
        pin_memory=config['memory_optimization']['pin_memory']
    )
    
    val_loader = DataLoader(
        val_dataset,
        batch_size=config['training']['batch_size'],
        shuffle=False,
        num_workers=config['memory_optimization']['dataloader_num_workers'],
        pin_memory=config['memory_optimization']['pin_memory']
    )
    
    test_loader = DataLoader(
        test_dataset,
        batch_size=config['training']['batch_size'],
        shuffle=False,
        num_workers=config['memory_optimization']['dataloader_num_workers'],
        pin_memory=config['memory_optimization']['pin_memory']
    )
    
    return {
        'train': train_loader,
        'val': val_loader,
        'test': test_loader,
        'tokenizer': tokenizer,
        'scaler': train_dataset.get_scaler()
    }

# 테스트 코드
if __name__ == "__main__":
    import yaml
    
    # 설정 로드
    with open('configs/training_config.yaml', 'r', encoding='utf-8') as f:
        config = yaml.safe_load(f)
    
    # 데이터 로더 테스트
    dataloaders = create_dataloaders(config)
    
    print("Dataset test:")
    train_batch = next(iter(dataloaders['train']))
    print(f"Batch keys: {train_batch.keys()}")
    print(f"Input IDs shape: {train_batch['input_ids'].shape}")
    print(f"Metadata shape: {train_batch['metadata'].shape}")
    print(f"Labels shape: {train_batch['labels'].shape}")
    print(f"Sample text: {train_batch['text'][0]}")
    print(f"Sample label: {train_batch['original_label'][0]}")