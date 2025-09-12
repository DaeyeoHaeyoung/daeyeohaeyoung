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

## 주요 기술 스택

- **React Native**: 19.0.0
- **Expo**: ^53.0.0
- **Expo Router**: ~5.0.2
- **Expo Components**: expo-barcode-scanner, expo-camera, expo-blur, expo-location 등
- **React Navigation**: @react-navigation/native, @react-navigation/bottom-tabs
- **아이콘**: @expo/vector-icons, lucide-react-native
- **기타**: react-native-web, react-native-svg, react-native-safe-area-context 등

## 폴더 구조

```
├── app/                # 페이지 및 라우팅
├── components/         # 재사용 가능한 컴포넌트
├── assets/             # 이미지 및 폰트 등 정적 파일
├── package.json
└── ...
```

---

## ⚙️ 빠른 시작

### 1. 의존성 설치

```bash
npm install
```

### 2. 개발 서버 실행

```bash
npm run dev
```

Expo 개발 서버가 실행됩니다. QR코드를 스캔하거나 브라우저에서 확인할 수 있습니다.

### 3. 웹 빌드

```bash
npm run build:web
```

웹 플랫폼용으로 앱을 빌드합니다.

### 4. 린트 체크

```bash
npm run lint
```
