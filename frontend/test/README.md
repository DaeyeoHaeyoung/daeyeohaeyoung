# 대여해영 - React Native App

이웃과 함께하는 스마트 대여 서비스

## 🚀 시작하기

### 설치

```bash
npm install
```

### 실행

```bash
# 개발 서버 시작 (터널 모드)
npm run dev

# 또는
npm start

# 웹 빌드
npm run build:web
```

> **터널 모드**: 외부 네트워크에서도 접속 가능하도록 `--tunnel` 옵션이 기본으로 설정되어 있습니다.

## 🔧 환경 설정 (Expo 권장 방식)

### 1. 환경변수 파일 생성

프로젝트 루트에 `.env` 파일을 생성하세요:

```bash
# .env
API_BASE_URL=http://j13b208.p.ssafy.io:8082
API_URL=http://j13b208.p.ssafy.io:8082/api
NODE_ENV=development
```

### 2. 환경별 설정 파일

환경별로 다른 설정이 필요한 경우:

```bash
# .env.development (개발 환경)
API_BASE_URL=http://localhost:8082
API_URL=http://localhost:8082/api

# .env.production (프로덕션 환경)
API_BASE_URL=https://api.daeyeohaeyoung.com
API_URL=https://api.daeyeohaeyoung.com/api
```

### 3. 앱에서 사용법

```typescript
import Constants from 'expo-constants';

// Expo 권장 방식
const { apiBaseUrl, apiUrl } = Constants.expoConfig?.extra ?? {};
```

## 📱 주요 기능

- **OAuth 로그인**: 카카오톡 소셜 로그인
- **물품 대여**: QR 코드 기반 대여/반납
- **실시간 채팅**: 대여자와 임대자 간 소통
- **결제 시스템**: 안전한 결제 및 정산

## 🛠 기술 스택

- **Framework**: React Native (Expo)
- **Navigation**: Expo Router
- **State Management**: Zustand
- **HTTP Client**: Axios
- **UI Components**: Custom Components
- **Authentication**: OAuth 2.0 + JWT

## 📄 API 문서

API 문서는 [Swagger UI](http://j13b208.p.ssafy.io:8082/swagger-ui/index.html)에서 확인할 수 있습니다.

## 🔑 환경변수 관리

### Expo 권장 구조

```
app.config.js         # dotenv로 .env 파일 로드 + extra로 주입
├── .env             # 기본 환경변수
├── .env.development # 개발 환경
├── .env.production  # 프로덕션 환경
└── config/
    └── environment.ts # 타입 안전한 설정 관리
```

### 주요 환경변수

| 변수명         | 설명                 | 예시                                 |
| -------------- | -------------------- | ------------------------------------ |
| `API_BASE_URL` | 백엔드 서버 기본 URL | `http://j13b208.p.ssafy.io:8082`     |
| `API_URL`      | API 엔드포인트 URL   | `http://j13b208.p.ssafy.io:8082/api` |
| `NODE_ENV`     | 실행 환경            | `development` / `production`         |

### 장점

✅ **Expo Go에서 바로 사용 가능**  
✅ **EAS Build 시에도 그대로 적용**  
✅ **환경별(.env.development, .env.production) 분기 가능**  
✅ **타입 안전성 보장**
