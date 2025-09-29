# AI 이상탐지 백엔드 서비스

S13P21B208 프로젝트의 AI 기반 이상탐지 백엔드 서비스입니다.

## 🎯 주요 기능

### 🔍 이상탐지 시스템
- **게시글 분류**: 정상(normal) / 광고(ad) / 사기(scam) 3-class 분류
- **하이브리드 접근**: ML 모델 + 룰 엔진 + 위험 평가 + 정책 결정 통합
- **실시간 분석**: 게시글 제목, 내용, 사용자 메타데이터 종합 분석
- **위험점수 산출**: 0~1 범위의 정량적 위험도 평가

### 🤖 챗봇 시스템
- 고객 문의 처리 및 자동 응답

## 📊 현재 성능 지표

| 지표 | 현재 성능 | 목표 |
|------|-----------|------|
| **정확도** | 98.7% | 90%+ |
| **평균 응답시간** | 0.014초 | <1초 |
| **처리량 (RPS)** | 69.8 | 50+ |
| **성공률** | 100% | 99%+ |

### 클래스별 성능
- **Normal**: 정밀도 100%, 재현율 100%
- **Ad**: 정밀도 100%, 재현율 96%
- **Scam**: 정밀도 96.2%, 재현율 100%

## 🏗 시스템 아키텍처

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   FastAPI       │    │  이상탐지 엔진    │    │  정책 결정      │
│   RESTful API   │───▶│  ML모델+룰엔진   │───▶│  4단계 액션     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                       ┌────────▼────────┐
                       │   위험점수 평가   │
                       │   통합 점수 산출  │
                       └─────────────────┘
```

### 핵심 구성요소
1. **ML 모델**: KoELECTRA 기반 텍스트 분류
2. **룰 엔진**: 키워드 및 패턴 기반 탐지
3. **위험 평가**: 모델+룰+사용자 메타 통합 점수
4. **정책 결정**: ALLOW, REVIEW_LIGHT, REVIEW_HARD, BLOCK

## 📋 분류 기준 및 위험도 평가

### 🏷 게시글 분류 기준

| 분류 | 설명 | 특징 |
|------|------|------|
| **Normal** | 정상 게시글 | 일반적인 거래/대여 게시글 |
| **Ad** | 광고성 게시글 | 상업적 홍보, 마케팅 목적 |
| **Scam** | 사기성 게시글 | 선입금 요구, 의심스러운 거래 |

### 🎯 위험점수 측정 방법

위험점수는 **0.0 ~ 1.0** 범위로 계산되며, 3개 구성요소의 가중합으로 산출됩니다:

```
최종 위험점수 = (ML모델 × 0.6) + (룰엔진 × 0.3) + (계정정보 × 0.1)
```

#### 구성요소별 세부 계산

1. **ML 모델 점수 (60% 가중치)**
   - KoELECTRA 모델의 Scam 클래스 확률값
   - 텍스트 내용 기반 위험도 판단

2. **룰 엔진 점수 (30% 가중치)**
   - 의심 키워드 매칭 결과
   - 패턴 기반 위험 요소 탐지

3. **계정 정보 점수 (10% 가중치)**
   - 계정 생성일 (신규 계정 위험)
   - 최근 30일 게시글 수 (과도한 활동)

### 📊 위험 수준 분류

| 위험 수준 | 점수 범위 | 설명 | 색상 |
|-----------|-----------|------|-------|
| **🟢 LOW** | 0.00 ~ 0.49 | 안전한 게시글 | 녹색 |
| **🟡 MEDIUM** | 0.50 ~ 0.69 | 주의 필요 | 노란색 |
| **🟠 HIGH** | 0.70 ~ 0.84 | 위험 게시글 | 주황색 |
| **🔴 CRITICAL** | 0.85 ~ 1.00 | 매우 위험 | 빨간색 |

### ⚡ 정책 액션 결정

위험점수에 따른 자동 액션 결정:

| 액션 | 점수 임계값 | 설명 | 처리 방식 |
|------|-------------|------|-----------|
| **🟢 ALLOW** | 0.00 ~ 0.49 | 자동 승인 | 즉시 게시 허용 |
| **🟡 REVIEW_LIGHT** | 0.50 ~ 0.69 | 간단 검토 | 자동 필터링 후 게시 |
| **🟠 REVIEW_HARD** | 0.70 ~ 0.84 | 정밀 검토 | 관리자 수동 검토 필요 |
| **🔴 BLOCK** | 0.85 ~ 1.00 | 즉시 차단 | 게시 차단 및 계정 제재 |

### 📈 실시간 위험도 분석 예시

**예시 게시글**: "아이폰 15 초특가! 선입금 후 택배발송"

```json
{
  "분석_결과": {
    "ml_model_score": 0.85,      // 85% Scam 확률
    "rule_engine_score": 0.90,   // 고위험 키워드 다수 탐지
    "account_score": 0.80,       // 신규 계정 + 다량 게시
    "final_risk_score": 0.86,    // 최종 위험점수
    "risk_level": "CRITICAL",    // 위험 수준
    "action": "BLOCK"            // 권장 액션
  }
}
```

## 🚀 빠른 시작

### 환경 요구사항
- Python 3.12+
- PyTorch 2.7.1
- CUDA 12.8 (GPU 사용시)
- FastAPI
- Docker & Docker Compose (컨테이너 실행시)

### 방법 1: Docker Compose 실행 (권장)

```bash
# 1. 저장소 클론
git clone <repository-url>
cd backend/ai

# 2. Docker Compose로 실행
docker compose up

# 백그라운드 실행
docker compose up -d

# 빌드와 함께 실행
docker compose up --build

# 로그 확인
docker compose logs -f

# 중지
docker compose down
```

**Docker 실행 특징:**
- **포트**: 8000번으로 자동 노출
- **GPU 지원**: NVIDIA GPU 자동 감지 및 사용
- **볼륨 마운트**: data, logs, evaluation_results 폴더 보존
- **헬스체크**: `/api/v1/health` 엔드포인트로 상태 모니터링

### 방법 2: 로컬 개발 환경

```bash
# 1. 저장소 클론
git clone <repository-url>
cd backend/ai

# 2. 가상환경 설정
python -m venv ai_env
ai_env\Scripts\activate  # Windows
# source ai_env/bin/activate  # Linux/Mac

# 3. 패키지 설치
pip install -r requirements.txt

# 4. 개발 서버 실행
python -m uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

### API 사용 예시

```bash
# 이상탐지 요청
curl -X POST "http://localhost:8000/api/v1/detect" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "아이폰 15 초특가",
    "description": "선입금시 택배 발송, 카톡 openchat 링크...",
    "owner_post_count_30d": 12,
    "owner_account_age_days": 8
  }'
```

**응답 예시:**
```json
{
  "label": "scam",
  "scores": {"normal": 0.05, "ad": 0.10, "scam": 0.85},
  "risk_score": 0.88,
  "risk_level": "high",
  "action_suggestion": "REVIEW_HARD",
  "confidence": 0.895,
  "processing_time_ms": 14.2
}
```

## 📁 프로젝트 구조

```
ai/
├── src/                           # 소스코드 (39개 Python 파일)
│   ├── main.py                   # FastAPI 애플리케이션 진입점
│   ├── api/                      # REST API 엔드포인트
│   │   ├── anomaly.py           # 이상탐지 API
│   │   ├── chatbot.py           # 챗봇 API
│   │   └── schemas.py           # 데이터 스키마
│   ├── core/                     # 핵심 설정
│   │   ├── config.py            # 중앙 설정 관리
│   │   ├── dependencies.py     # 의존성 주입
│   │   └── logging_config.py   # 고급 로깅 시스템
│   ├── models/                   # ML 모델
│   │   ├── hybrid_model.py     # 하이브리드 모델
│   │   └── anomaly_detection.py
│   ├── services/                 # 비즈니스 로직
│   │   ├── detection/           # 탐지 서비스
│   │   ├── risk/               # 위험 평가
│   │   ├── policy/             # 정책 결정
│   │   └── rules/              # 룰 엔진
│   ├── evaluation/              # 성능 평가
│   │   └── evaluator.py        # 성능 측정 도구
│   └── utils/                   # 유틸리티
├── data/                         # 데이터셋
│   ├── train.csv               # 학습 데이터
│   ├── val.csv                 # 검증 데이터
│   ├── test.csv                # 테스트 데이터 (75개 샘플)
│   └── models/                 # 저장된 모델
├── evaluation_results/           # 성능 평가 결과
│   ├── performance_report.md   # 상세 성능 리포트
│   ├── detailed_results.csv    # 개별 요청 결과
│   └── performance_summary.csv # 성능 지표 요약
├── logs/                        # 로그 파일 (일별 순환)
│   ├── app.log                 # 전체 애플리케이션 로그
│   ├── error.log               # 에러 로그
│   └── access.log              # API 접근 로그
├── tests/                       # 테스트 코드
├── docs/                        # 문서
└── notebooks/                   # Jupyter 노트북
```

## 🔧 성능 평가

### 성능 테스트 실행
```bash
# 전체 성능 평가 실행
python run_evaluation.py
```

### 평가 결과 확인
- **상세 리포트**: `evaluation_results/performance_report.md`
- **원시 데이터**: `evaluation_results/detailed_results.csv`
- **성능 요약**: `evaluation_results/performance_summary.csv`

### 주요 측정 지표
- **정확도**: 전체 예측 정확도 및 클래스별 성능
- **응답시간**: API 요청 처리 시간 분석
- **처리량**: 초당 처리 가능한 요청 수 (RPS)
- **위험점수**: 모델 신뢰도 및 점수 분포
- **안정성**: 성공률 및 에러 분석

## 📋 로깅 시스템

### 로그 파일 구조
- **app.log**: 모든 애플리케이션 로그 (일별 순환)
- **error.log**: 에러 레벨 이상의 로그만
- **access.log**: API 접근 로그 (uvicorn/fastapi)

### 로그 순환 정책
- **일별 순환**: 매일 자정에 새 파일 생성
- **보관 기간**: 30일 자동 삭제
- **파일명**: `app.log.2025-09-16` (날짜별)

## 🔗 API 문서

서버 실행 후 다음 URL에서 API 문서를 확인할 수 있습니다:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 📈 개발 현황

- **총 Python 파일**: 39개
- **테스트 데이터**: 75개 샘플 (normal: 25, ad: 25, scam: 25)
- **현재 정확도**: 98.7%
- **평균 응답시간**: 0.014초
- **시스템 안정성**: 100% 성공률

## 🛠 기술 스택

- **Backend**: FastAPI, Python 3.12
- **ML Framework**: PyTorch 2.7.1, Transformers
- **NLP Model**: KoELECTRA (monologg/koelectra-small-v3-discriminator)
- **Database**: CSV 기반 데이터 저장
- **Logging**: 구조화된 로깅 시스템
- **API**: RESTful API with OpenAPI/Swagger

## 📝 라이선스

이 프로젝트는 S13P21B208 프로젝트의 일부입니다.