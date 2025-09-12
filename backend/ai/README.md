# AI 백엔드 서비스

S13P21B208 프로젝트의 AI 백엔드 서비스입니다.

## 주요 기능

- 이상탐지 시스템 (게시글 분류: 정상/광고/사기)
- 챗봇 시스템

## 개발 환경

- Python 3.12.10
- PyTorch 2.7.1 (CUDA 12.8)
- FastAPI
- NVIDIA GeForce RTX 3050 Ti

## 설치 및 실행

### 1. 가상환경 설정

```bash
# 가상환경 생성
python -m venv ai_env

# 가상환경 활성화 (Windows)
ai_env\Scripts\activate

# 가상환경 활성화 (Linux/Mac)
source ai_env/bin/activate
```

### 2. 패키지 설치

```bash
# pip 업그레이드
python -m pip install --upgrade pip

# 의존성 설치
pip install -r requirements.txt
```

### 3. 개발 서버 실행

```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

## 프로젝트 구조

```
ai/
├── docs/                   # 문서
├── src/                    # 소스코드
│   ├── main.py            # FastAPI 애플리케이션 진입점
│   ├── models/            # ML 모델 관련
│   ├── api/               # API 라우터
│   ├── core/              # 핵심 설정
│   ├── services/          # 비즈니스 로직
│   └── utils/             # 유틸리티
├── tests/                 # 테스트 코드
├── data/                  # 데이터 파일
├── notebooks/            # Jupyter 노트북
├── requirements.txt      # 패키지 의존성
└── README.md
```

## API 문서

서버 실행 후 http://localhost:8000/docs 에서 Swagger UI를 통해 API 문서를 확인할 수 있습니다.

## 개발 가이드

자세한 개발 환경 설정은 [개발환경설정보고서](docs/개발환경설정보고서.md)를 참조하세요.