import torch
import torch.nn as nn
import torch.nn.functional as F
from transformers import AutoModel, AutoConfig
from typing import Dict, Optional

class HybridAnomalyDetector(nn.Module):
    """
    KoELECTRA + 메타데이터를 결합한 하이브리드 이상탐지 모델
    """
    
    def __init__(
        self,
        model_name: str = "monologg/koelectra-small-v3-discriminator",
        num_classes: int = 3,
        metadata_dim: int = 2,
        hidden_size: int = 768,
        dropout_rate: float = 0.1,
        freeze_backbone: bool = False
    ):
        super(HybridAnomalyDetector, self).__init__()
        
        self.num_classes = num_classes
        self.hidden_size = hidden_size
        self.metadata_dim = metadata_dim
        
        # 1. 텍스트 인코더 (KoELECTRA)
        self.text_encoder = AutoModel.from_pretrained(model_name)
        
        # Backbone 고정 여부
        if freeze_backbone:
            for param in self.text_encoder.parameters():
                param.requires_grad = False
        
        # 2. 메타데이터 인코더 (MLP)
        self.metadata_encoder = nn.Sequential(
            nn.Linear(metadata_dim, 64),
            nn.ReLU(),
            nn.Dropout(dropout_rate),
            nn.Linear(64, 32),
            nn.ReLU(),
            nn.Dropout(dropout_rate)
        )
        
        # 3. 피처 결합 및 분류 헤드
        combined_dim = hidden_size + 32  # 텍스트(768) + 메타데이터(32)
        
        self.classifier = nn.Sequential(
            nn.Linear(combined_dim, 256),
            nn.ReLU(),
            nn.Dropout(dropout_rate),
            nn.Linear(256, 64),
            nn.ReLU(),
            nn.Dropout(dropout_rate),
            nn.Linear(64, num_classes)
        )
        
        # 가중치 초기화
        self._init_weights()
    
    def _init_weights(self):
        """가중치 초기화"""
        for module in [self.metadata_encoder, self.classifier]:
            for layer in module:
                if isinstance(layer, nn.Linear):
                    torch.nn.init.xavier_uniform_(layer.weight)
                    if layer.bias is not None:
                        torch.nn.init.constant_(layer.bias, 0)
    
    def forward(
        self, 
        input_ids: torch.Tensor, 
        attention_mask: torch.Tensor, 
        metadata: torch.Tensor,
        return_attention_weights: bool = False
    ):
        """
        순전파
        
        Args:
            input_ids: [batch_size, seq_len]
            attention_mask: [batch_size, seq_len]
            metadata: [batch_size, metadata_dim]
            return_attention_weights: attention 가중치 반환 여부
        
        Returns:
            logits: [batch_size, num_classes]
        """
        
        # 1. 텍스트 인코딩
        text_outputs = self.text_encoder(
            input_ids=input_ids,
            attention_mask=attention_mask,
            output_attentions=return_attention_weights
        )
        
        # [CLS] 토큰의 임베딩 사용
        text_features = text_outputs.last_hidden_state[:, 0, :]  # [batch_size, hidden_size]
        
        # 2. 메타데이터 인코딩
        metadata_features = self.metadata_encoder(metadata)  # [batch_size, 32]
        
        # 3. 피처 결합
        combined_features = torch.cat([text_features, metadata_features], dim=1)
        
        # 4. 분류
        logits = self.classifier(combined_features)
        
        if return_attention_weights:
            return logits, text_outputs.attentions
        
        return logits
    
    def predict_proba(
        self, 
        input_ids: torch.Tensor, 
        attention_mask: torch.Tensor, 
        metadata: torch.Tensor
    ):
        """확률 예측"""
        with torch.no_grad():
            logits = self.forward(input_ids, attention_mask, metadata)
            probabilities = F.softmax(logits, dim=-1)
        return probabilities
    
    def predict(
        self, 
        input_ids: torch.Tensor, 
        attention_mask: torch.Tensor, 
        metadata: torch.Tensor
    ):
        """라벨 예측"""
        probabilities = self.predict_proba(input_ids, attention_mask, metadata)
        predictions = torch.argmax(probabilities, dim=-1)
        return predictions

def create_model(config: Dict) -> HybridAnomalyDetector:
    """설정으로부터 모델 생성"""
    model_config = config['model']
    
    model = HybridAnomalyDetector(
        model_name=model_config['base_model'],
        num_classes=model_config['num_classes'],
        metadata_dim=model_config['metadata_dim'],
        hidden_size=model_config['hidden_size'],
        dropout_rate=model_config['dropout_rate']
    )
    
    return model