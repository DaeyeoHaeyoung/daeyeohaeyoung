# AI 이상탐지 서비스 Docker 이미지
# PyTorch 2.7.1+CUDA 12.8 호환 버전 사용
FROM pytorch/pytorch:2.7.0-cuda12.8-cudnn9-runtime

# 메타데이터
LABEL maintainer="S13P21B208 Team"
LABEL description="AI-powered anomaly detection service"
LABEL version="2.0.0"

# 환경 변수 설정
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1
ENV CUDA_VISIBLE_DEVICES=0
ENV PYTORCH_CUDA_ALLOC_CONF=max_split_size_mb:128

# 작업 디렉토리 설정
WORKDIR /app

# 시스템 패키지 업데이트 및 필수 도구 설치
RUN apt-get update && apt-get install -y \
    wget \
    curl \
    git \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Python 패키지 설치
COPY requirements.docker.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.docker.txt

# 애플리케이션 소스 코드 복사
COPY . .

# 디렉토리 권한 설정
RUN mkdir -p /app/logs /app/evaluation_results && \
    chmod -R 755 /app

# 모델 파일 존재 여부 확인 (선택적)
RUN if [ ! -f "/app/data/models/best_model.pt" ]; then \
        echo "Warning: Model file not found. Please ensure model is available."; \
    fi

# 포트 노출
EXPOSE 8000

# 헬스체크
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8000/api/v1/health || exit 1

# 시작 스크립트 실행
CMD ["python", "-m", "uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000"]