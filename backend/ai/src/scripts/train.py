import os
import sys
import yaml
import torch
import torch.nn as nn
from torch.cuda.amp import GradScaler
from torch.amp import autocast
import wandb
from tqdm import tqdm
import numpy as np
from sklearn.metrics import accuracy_score, f1_score, classification_report, confusion_matrix
import argparse
from pathlib import Path

# 프로젝트 루트를 sys.path에 추가
project_root = Path(__file__).parent.parent.parent
sys.path.append(str(project_root))

from src.training.dataset import create_dataloaders
from src.models.hybrid_model import create_model
from src.utils.metrics import compute_metrics

class Trainer:
    def __init__(self, config, use_wandb=True):
        self.config = config
        self.use_wandb = use_wandb
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        
        # 디렉토리 생성
        os.makedirs(config['paths']['model_save_dir'], exist_ok=True)
        os.makedirs(config['paths']['checkpoint_dir'], exist_ok=True)
        os.makedirs(config['paths']['experiment_dir'], exist_ok=True)
        os.makedirs(config['paths']['logs_dir'], exist_ok=True)
        
        # 실험 ID 생성 (타임스탬프 기반)
        import datetime
        self.experiment_id = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        self.experiment_dir = os.path.join(config['paths']['experiment_dir'], f"exp_{self.experiment_id}")
        os.makedirs(self.experiment_dir, exist_ok=True)
        
        # 데이터 로더 생성
        print("Loading datasets...")
        self.dataloaders = create_dataloaders(config)
        
        # 모델 생성
        print("Creating model...")
        self.model = create_model(config).to(self.device)
        
        # 옵티마이저 설정
        self.optimizer = torch.optim.AdamW(
            self.model.parameters(),
            lr=float(config['training']['learning_rate']),
            weight_decay=float(config['training']['weight_decay'])
        )
        
        # 스케줄러 설정
        total_steps = len(self.dataloaders['train']) * config['training']['num_epochs']
        warmup_steps = int(total_steps * config['training']['warmup_ratio'])
        
        from transformers import get_linear_schedule_with_warmup
        self.scheduler = get_linear_schedule_with_warmup(
            self.optimizer,
            num_warmup_steps=warmup_steps,
            num_training_steps=total_steps
        )
        
        # 손실 함수
        self.criterion = nn.CrossEntropyLoss()
        
        # Mixed Precision 설정
        self.scaler = GradScaler() if config['training']['mixed_precision'] else None
        
        # Early Stopping
        self.best_f1 = 0
        self.patience_counter = 0
        
        # Wandb 초기화
        if self.use_wandb:
            wandb.init(
                project=config['wandb']['project'],
                name=config['wandb']['name'],
                config=config,
                tags=config['wandb']['tags']
            )
    
    def train_epoch(self):
        self.model.train()
        total_loss = 0
        predictions, labels = [], []
        
        progress_bar = tqdm(self.dataloaders['train'], desc="Training")
        
        for step, batch in enumerate(progress_bar):
            # 데이터를 GPU로 이동
            input_ids = batch['input_ids'].to(self.device)
            attention_mask = batch['attention_mask'].to(self.device)
            metadata = batch['metadata'].to(self.device)
            batch_labels = batch['labels'].to(self.device)
            
            self.optimizer.zero_grad()
            
            # Mixed Precision 순전파
            if self.scaler:
                with autocast('cuda'):
                    logits = self.model(input_ids, attention_mask, metadata)
                    loss = self.criterion(logits, batch_labels)
                
                self.scaler.scale(loss).backward()
                
                # Gradient Accumulation
                if (step + 1) % self.config['training']['gradient_accumulation'] == 0:
                    self.scaler.step(self.optimizer)
                    self.scaler.update()
                    self.scheduler.step()
            else:
                logits = self.model(input_ids, attention_mask, metadata)
                loss = self.criterion(logits, batch_labels)
                loss.backward()
                
                # Gradient Accumulation
                if (step + 1) % self.config['training']['gradient_accumulation'] == 0:
                    self.optimizer.step()
                    self.scheduler.step()
            
            total_loss += loss.item()
            
            # 예측값 저장
            preds = torch.argmax(logits, dim=-1).cpu().numpy()
            predictions.extend(preds)
            labels.extend(batch_labels.cpu().numpy())
            
            # 진행률 업데이트
            progress_bar.set_postfix({'loss': loss.item()})
        
        # 메트릭 계산
        avg_loss = total_loss / len(self.dataloaders['train'])
        train_acc = accuracy_score(labels, predictions)
        train_f1 = f1_score(labels, predictions, average='macro')
        
        return {
            'train_loss': avg_loss,
            'train_accuracy': train_acc,
            'train_f1_macro': train_f1
        }
    
    def validate(self):
        self.model.eval()
        total_loss = 0
        predictions, labels = [], []
        
        with torch.no_grad():
            for batch in tqdm(self.dataloaders['val'], desc="Validation"):
                input_ids = batch['input_ids'].to(self.device)
                attention_mask = batch['attention_mask'].to(self.device)
                metadata = batch['metadata'].to(self.device)
                batch_labels = batch['labels'].to(self.device)
                
                if self.scaler:
                    with autocast('cuda'):
                        logits = self.model(input_ids, attention_mask, metadata)
                        loss = self.criterion(logits, batch_labels)
                else:
                    logits = self.model(input_ids, attention_mask, metadata)
                    loss = self.criterion(logits, batch_labels)
                
                total_loss += loss.item()
                
                preds = torch.argmax(logits, dim=-1).cpu().numpy()
                predictions.extend(preds)
                labels.extend(batch_labels.cpu().numpy())
        
        # 메트릭 계산
        avg_loss = total_loss / len(self.dataloaders['val'])
        val_acc = accuracy_score(labels, predictions)
        val_f1 = f1_score(labels, predictions, average='macro')
        
        return {
            'val_loss': avg_loss,
            'val_accuracy': val_acc,
            'val_f1_macro': val_f1,
            'predictions': predictions,
            'labels': labels
        }
    
    def train(self):
        print(f"Training on {self.device}")
        print(f"Model parameters: {sum(p.numel() for p in self.model.parameters()):,}")
        
        for epoch in range(self.config['training']['num_epochs']):
            print(f"\nEpoch {epoch+1}/{self.config['training']['num_epochs']}")
            
            # 학습
            train_metrics = self.train_epoch()
            
            # 검증
            val_metrics = self.validate()
            
            # 메트릭 출력
            print(f"Train Loss: {train_metrics['train_loss']:.4f}, "
                  f"Train Acc: {train_metrics['train_accuracy']:.4f}, "
                  f"Train F1: {train_metrics['train_f1_macro']:.4f}")
            print(f"Val Loss: {val_metrics['val_loss']:.4f}, "
                  f"Val Acc: {val_metrics['val_accuracy']:.4f}, "
                  f"Val F1: {val_metrics['val_f1_macro']:.4f}")
            
            # Wandb 로깅
            if self.use_wandb:
                wandb.log({
                    **train_metrics,
                    **{k: v for k, v in val_metrics.items() if k not in ['predictions', 'labels']},
                    'epoch': epoch + 1
                })
            
            # 모델 저장 (Best F1 기준)
            current_f1 = val_metrics['val_f1_macro']
            
            # 체크포인트 저장 (매 에폭)
            checkpoint_path = os.path.join(
                self.config['paths']['checkpoint_dir'],
                f"checkpoint_epoch_{epoch+1:03d}_f1_{current_f1:.4f}.pt"
            )
            torch.save({
                'epoch': epoch + 1,
                'model_state_dict': self.model.state_dict(),
                'optimizer_state_dict': self.optimizer.state_dict(),
                'scheduler_state_dict': self.scheduler.state_dict(),
                'current_f1': current_f1,
                'config': self.config,
                'scaler': self.dataloaders['scaler']
            }, checkpoint_path)
            
            # 최고 성능 모델 업데이트
            if current_f1 > self.best_f1:
                self.best_f1 = current_f1
                self.patience_counter = 0
                
                # 실험별 최고 모델 저장
                experiment_best_path = os.path.join(
                    self.experiment_dir,
                    f"best_model_f1_{current_f1:.4f}.pt"
                )
                torch.save({
                    'epoch': epoch + 1,
                    'model_state_dict': self.model.state_dict(),
                    'optimizer_state_dict': self.optimizer.state_dict(),
                    'scheduler_state_dict': self.scheduler.state_dict(),
                    'best_f1': self.best_f1,
                    'config': self.config,
                    'scaler': self.dataloaders['scaler'],
                    'experiment_id': self.experiment_id
                }, experiment_best_path)
                
                # 전체 최고 모델 저장 (data/models/best_model.pt)
                best_model_path = self.config['paths']['best_model_path']
                torch.save({
                    'epoch': epoch + 1,
                    'model_state_dict': self.model.state_dict(),
                    'optimizer_state_dict': self.optimizer.state_dict(),
                    'scheduler_state_dict': self.scheduler.state_dict(),
                    'best_f1': self.best_f1,
                    'config': self.config,
                    'scaler': self.dataloaders['scaler'],
                    'experiment_id': self.experiment_id
                }, best_model_path)
                
                print(f"New best model saved: F1 = {current_f1:.4f}")
                print(f"  - Experiment: {experiment_best_path}")
                print(f"  - Best overall: {best_model_path}")
                
                # 분류 리포트 출력
                labels_list = ['normal', 'ad', 'scam']
                report = classification_report(
                    val_metrics['labels'], 
                    val_metrics['predictions'],
                    target_names=labels_list,
                    digits=4
                )
                print("Classification Report:")
                print(report)
                
            else:
                self.patience_counter += 1
                print(f"No improvement. Patience: {self.patience_counter}/{self.config['early_stopping']['patience']}")
                
                # Early Stopping
                if self.patience_counter >= self.config['early_stopping']['patience']:
                    print("Early stopping triggered!")
                    break
        
        print(f"\nTraining completed! Best F1: {self.best_f1:.4f}")
        
        if self.use_wandb:
            wandb.finish()

def main():
    parser = argparse.ArgumentParser(description='Train Anomaly Detection Model')
    parser.add_argument('--config', type=str, default='configs/training_config.yaml',
                       help='Path to config file')
    parser.add_argument('--no-wandb', action='store_true',
                       help='Disable Weights & Biases logging')
    
    args = parser.parse_args()
    
    # 설정 로드
    with open(args.config, 'r', encoding='utf-8') as f:
        config = yaml.safe_load(f)
    
    # 학습 시작
    trainer = Trainer(config, use_wandb=not args.no_wandb)
    trainer.train()

if __name__ == "__main__":
    main()