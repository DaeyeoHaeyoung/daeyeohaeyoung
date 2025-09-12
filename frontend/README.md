# 대여해영 2.0

> **프로젝트 소개**: AI 기술 기반 **안전결제 대여 서비스**의 모바일 클라이언트입니다. QR·전자서명 기반의 확정 흐름, 보증금/대여료 결제 및 정산, 1:1 채팅, 게시글 이상거래 탐지, RAG 챗봇을 제공합니다.

---

## ✨ MVP 스코프

- **결제 시스템**

  - 보증금 + 대여료 결제(홀딩)
  - 보증금 정산(부분/전체)

- **대여 시스템**

  - 게시판(목록/상세/작성/수정/삭제)
  - 1:1 채팅(WebSocket)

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
- **QR/카메라**: `react-native-vision-camera` (+ QR plugin) react-native-qrcode-svg (QR 생성)
- **전자서명**: `react-native-signature-canvas` (또는 signature-capture)
- **알림**: FCM(안드)/APNs(iOS) – 메시지/상태 변경 푸시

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
