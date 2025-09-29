# Docker 배포 환경 설계서

## 🎯 목표
- CUDA 지원 Docker 환경에서 AI 이상탐지 서비스 구동
- 1인 개발자 친화적 간단한 배포 구조
- 의존성 문제 최소화 및 빌드 시간 단축

## 🏗 아키텍처 설계

### 배포 방식
```
Local Development → Docker Build → Container Run
      ↓
  Source Copy → Image Build → Service Start
```

### 컨테이너 구조
```
┌─────────────────────────────────────┐
│        AI Detection Service        │
├─────────────────────────────────────┤
│  FastAPI App (Port 8000)           │
├─────────────────────────────────────┤
│  Python 3.12 + PyTorch + CUDA      │
├─────────────────────────────────────┤
│  Ubuntu 22.04 + CUDA Runtime       │
└─────────────────────────────────────┘
```

## 📋 Docker 구성 요소

### 1. Base Image 선택
```dockerfile
# CUDA 지원 PyTorch 공식 이미지 사용 (의존성 문제 최소화)
FROM pytorch/pytorch:2.1.0-cuda12.1-cudnn8-runtime
```

**선택 이유:**
- PyTorch + CUDA 환경 사전 구성
- 의존성 충돌 위험 최소화
- 검증된 안정적 환경

### 2. 의존성 설치 전략
```dockerfile
# 1단계: 시스템 패키지 (변경 빈도 낮음)
RUN apt-get update && apt-get install -y ...

# 2단계: Python 패키지 (Docker Layer 캐싱 활용)
COPY requirements.txt .
RUN pip install -r requirements.txt

# 3단계: 애플리케이션 코드 (변경 빈도 높음)
COPY . /app
```

### 3. 파일 구조
```
ai/
├── Dockerfile              # 메인 컨테이너 정의
├── docker-compose.yml      # 서비스 오케스트레이션
├── .dockerignore           # 불필요 파일 제외
├── docker/
│   ├── requirements.txt    # Docker용 패키지 목록
│   └── startup.sh         # 컨테이너 시작 스크립트
└── src/                   # 애플리케이션 소스
```

## ⚡ 최적화 전략

### 빌드 시간 단축
1. **Multi-stage Build 미사용**: 1인 개발용 단순 구조
2. **Layer 캐싱 활용**: 변경 빈도별 COPY 순서 최적화
3. **Base Image 고정**: 안정적 버전 사용

### CUDA 호환성 보장
1. **Host CUDA 버전 확인 필수**
2. **Container Runtime**: nvidia-docker2 또는 Docker with nvidia runtime
3. **GPU 메모리 관리**: 환경변수로 제어

## 🚀 실행 방법

### 빠른 시작
```bash
# 1. GPU 지원 확인
nvidia-smi

# 2. 컨테이너 빌드 & 실행
docker-compose up --build

# 3. 서비스 접근
curl http://localhost:8000/docs
```

### 개발 모드
```bash
# 소스 코드 마운트로 실시간 개발
docker-compose -f docker-compose.dev.yml up
```

## 📦 환경 변수 설정

### 필수 환경 변수
```bash
CUDA_VISIBLE_DEVICES=0        # 사용할 GPU 지정
PYTORCH_CUDA_ALLOC_CONF=max_split_size_mb:128  # 메모리 최적화
MODEL_PATH=/app/data/models/best_model.pt      # 모델 경로
LOG_LEVEL=INFO                # 로그 레벨
```

### Docker Compose 설정
```yaml
services:
  ai-detection:
    build: .
    ports:
      - "8000:8000"
    environment:
      - CUDA_VISIBLE_DEVICES=0
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
```

## 🔧 개발 환경 고려사항

### 1인 개발자 친화적 설계
- **간단한 명령어**: `docker-compose up` 한 번으로 완료
- **빠른 디버깅**: 로그 실시간 확인 가능
- **코드 수정**: 볼륨 마운트로 즉시 반영

### 데이터 관리
```yaml
volumes:
  - ./data:/app/data          # 모델 파일
  - ./logs:/app/logs          # 로그 파일
  - ./evaluation_results:/app/evaluation_results  # 평가 결과
```

## ⚠️ 주의사항

### CUDA 호환성 체크리스트
- [ ] Host CUDA 버전 ≥ Container CUDA 버전
- [ ] nvidia-docker2 설치 확인
- [ ] GPU 메모리 충분한지 확인 (최소 4GB 권장)
- [ ] PyTorch CUDA 버전 매칭

### 트러블슈팅 가이드
```bash
# GPU 인식 확인
docker run --rm --gpus all nvidia/cuda:12.1-base-ubuntu22.04 nvidia-smi

# PyTorch CUDA 확인
docker exec -it container_name python -c "import torch; print(torch.cuda.is_available())"
```

## 📊 리소스 요구사항

### 최소 사양
- **RAM**: 8GB
- **GPU**: CUDA 지원 GPU (4GB VRAM)
- **Storage**: 10GB (모델 + 의존성)

### 권장 사양
- **RAM**: 16GB
- **GPU**: RTX 3060 이상 (8GB VRAM)
- **Storage**: 20GB (여유 공간)

## 🎯 배포 체크리스트

### 배포 전 확인사항
- [ ] 모델 파일 존재 확인
- [ ] 환경변수 설정 완료
- [ ] GPU 드라이버 설치 확인
- [ ] Docker & nvidia-docker2 설치
- [ ] 포트 8000 사용 가능 확인

### 성능 검증
- [ ] 컨테이너 시작 시간 < 2분
- [ ] API 응답 시간 < 1초
- [ ] GPU 메모리 사용률 정상
- [ ] 로그 파일 정상 생성

---

**다음 단계**: Dockerfile 및 docker-compose.yml 구현