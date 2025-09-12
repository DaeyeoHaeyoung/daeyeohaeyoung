# 대여해영 2.0 – React Native / TypeScript 프론트엔드 README (MVP)

> **프로젝트 소개**: AI 기술 기반 **안전결제 대여 서비스**의 모바일 클라이언트입니다. QR·전자서명 기반의 확정 흐름, 보증금/대여료 결제 및 정산, 1:1 채팅, 게시글 이상거래 탐지, RAG 챗봇을 제공합니다.

---

## ✨ MVP 스코프

- **결제 시스템**

  - 보증금 + 대여료 결제(홀딩) / 보증금 정산(부분/전체)

- **대여 시스템**

  - 게시판(목록/상세/작성/수정/삭제), 1:1 채팅(WebSocket)

- **AI 기능**

  - 게시글 기반 이상 거래 탐지(모델 + 룰 기반)
  - RAG 기반 챗봇(FAQ/정책/약관 지식베이스)

---

## 🧱 기술 스택

- **App**: React Native (0.7x+), TypeScript (ES2022)
- **상태 관리**: Zustand (앱 상태) + TanStack Query (서버 상태)
- **네비게이션**: React Navigation (stack + tabs)
- **네트워킹**: Axios + 인터셉터(JWT, 재시도, 멱등키)
- **실시간**: WebSocket (예: Socket.IO client) – 채팅/상태 이벤트
- **QR/카메라**: `react-native-vision-camera` (+ QR plugin)
- **전자서명**: `react-native-signature-canvas` (또는 signature-capture)
- **이미지 업로드**: S3 Presigned URL (PUT) + 이미지 뷰어
- **알림**: FCM(안드)/APNs(iOS) – 메시지/상태 변경 푸시
- **품질**: ESLint + Prettier + Jest + React Native Testing Library
- **빌드/배포(선택)**: EAS(Expo) 또는 Fastlane + GitHub Actions

> UI 라이브러리는 프로젝트 취향에 따라 `react-native-paper` / `NativeWind` / `Tamagui` 중 하나로 통일 추천.

---

## 📂 폴더 구조

```
apps/mobile
├─ src
│  ├─ app/                 # 엔트리/네비게이션/루트 프로바이더
│  ├─ screens/             # 화면 단위 (PostList, PostDetail, Chat, Rental ...)
│  ├─ components/          # 공용 UI 컴포넌트(Button, Card, Badge, QRView ...)
│  ├─ features/            # 도메인 모듈(post, rental, chat, payment, ai)
│  │   ├─ post/
│  │   ├─ rental/
│  │   ├─ chat/
│  │   ├─ payment/
│  │   └─ ai/
│  ├─ hooks/               # 공용 훅(useAuth, useIdempotency, useImagePicker)
│  ├─ libs/                # axios, ws, storage, analytics, notification
│  ├─ store/               # Zustand stores (authStore, uiStore, rentalStore)
│  ├─ services/            # API 클라이언트 계층
│  ├─ types/               # 전역 타입(defs)
│  ├─ utils/               # 유틸(validator, formatter, geo)
│  └─ theme/               # 색상/타이포/스페이싱 토큰
├─ ios / android           # 네이티브 프로젝트
└─ tests                   # 유닛/컴포넌트 테스트
```

---

## ⚙️ 빠른 시작

### 1) 사전 요구사항

- Node LTS, yarn(또는 pnpm), JDK 17, Xcode(맥), Android Studio(SDK/NDK)
- iOS: `cd ios && pod install`

### 2) 설치 & 실행

```bash
yarn install
# 개발 서버
yarn start
# 안드로이드
yarn android
# iOS (Mac)
yarn ios
```
