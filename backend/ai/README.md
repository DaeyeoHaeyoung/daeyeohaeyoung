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

## 🚀 빠른 시작

### 환경 요구사항
- Python 3.12+
- PyTorch 2.7.1
- CUDA 12.8 (GPU 사용시)
- FastAPI

### 설치 및 실행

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
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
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