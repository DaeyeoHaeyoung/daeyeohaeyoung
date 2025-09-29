---

### **1) 시스템 및 소프트웨어 구성**

프로젝트를 구동하는 데 필요한 주요 소프트웨어와 개발 환경 정보입니다.

| 구분 | 제품명 | 버전 | 설정 값 / 참고사항 |
| --- | --- | --- | --- |
| **개발 IDE** |  |  |  |
|  | IntelliJ IDEA | 2024.01 |  |
|  | Visual Studio Code | 2024.01 |  |
| **언어 (Language)** |  |  |  |
|  | Java (JVM) | 17 | Spring Boot 실행에 사용 |
|  | Python | 3.11 | FastAPI 실행에 사용 |
|  | TypeScript | ~5.9.2 | React Native 개발에 사용 |
| **백엔드 (Backend)** |  |  |  |
|  | Spring Boot | 3.3.5 |  |
|  | JPA (Hibernate) | 6.5.3.Final |  |
|  | FastAPI | 0.116.1 |  |
| **프론트엔드 (Frontend)** |  |  |  |
|  | React Native |  | 메인 프레임워크 |
| **데이터베이스 (DB)** |  |  |  |
|  | MySQL | 9.4.0 |  |
| **WAS** |  |  |  |
|  | 내장 Tomcat | 10.1.42 | Spring Boot에 내장되어 별도 설치 불필요 |
| **인프라 (Infra)** |  |  |  |
|  | GitLab |  | 소스 코드 관리 |
|  | Jenkins | 2.516.2 |  |
|  | Docker | Docker version 28.3.2 |  |

---

### 2) 빌드 시 환경 변수

Jenkins/로컬 빌드 시 필요한 환경 변수 목록.

### Spring Boot (Backend)

`backend/src/main/resources/application.yml` 기준

| 구분 | 키 | 기본값/예시 | 비고 |
| --- | --- | --- | --- |
| DB | `DB_HOST` | **daeyeo-mysql** | Adminer와 동일 호스트명 |
|  | `DB_PORT` | `3306` |  |
|  | `DB_NAME` | **daeyeo** |  |
|  | `DB_USER` | **daeyeo** |  |
|  | `DB_PASSWORD` | (주입) |  |
| JDBC URL(참고) | `SPRING_DATASOURCE_URL` | `jdbc:mysql://${DB_HOST}:${DB_PORT}/${DB_NAME}?useSSL=false&allowPublicKeyRetrieval=true&useUnicode=true&characterEncoding=UTF-8&serverTimezone=Asia/Seoul` | 자동 구성됨 |
| Redis | `REDIS_HOST` / `REDIS_PORT` | `localhost` / `6379` | Docker 네트워크면 서비스명 사용 |
| RabbitMQ | `RABBITMQ_HOST` / `RABBITMQ_PORT` | `localhost` / `5672` |  |
| Kakao OAuth2 | `KAKAO_CLIENT_ID` | (발급값) | redirect: `{baseUrl}/login/oauth2/code/kakao` |
| Mail | `MAIL_HOST` / `MAIL_PORT` | `smtp.gmail.com` / `587` |  |
|  | `MAIL_USERNAME` / `MAIL_PASSWORD` | (주입 권장) | yml의 노출값 **시크릿 전환 권장** |
| Mail 기타 | `MAIL_SMTP_AUTH` / `MAIL_SMTP_STARTTLS_ENABLE` / `MAIL_SMTP_STARTTLS_REQUIRED` | `true`/`true`/`true` |  |
| Mail timeout | `MAIL_CONNECTION_TIMEOUT` / `MAIL_TIMEOUT` / `MAIL_WRITE_TIMEOUT` | `5000` | ms |
| 로그 | `LOG_FILE_PATH` / `LOG_FILE_NAME` | `backend/daeyeohaeyoung/logs` / `daeyeohaeyoung-api` |  |
| Redirect | `REDIRECT_BASE_URL` | `exp://login` | RN/Expo 리다이렉트 |
| AWS | `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | (주입) | **반드시 시크릿** |
| 서명키 | `SIGNING_KS_PASSWORD` / `SIGNING_KEY_PASSWORD` | (주입) | keystore는 기본 **classpath**(개발), 배포는 파일 경로 권장 |
| JWT | `JWT_SECRET`(권장) | (주입) | yml 하드코드 → **환경변수로 이전 권장** |

> JPA 타임존: hibernate.jdbc.time_zone=Asia/Seoul 이미 설정되어 있음.
> 

### Jenkins

파이프라인/크리덴셜 ID

- GitLab Repository Access: `gitlab-repo-credentials`
- GitLab API Token: `gitlab-api-token`
- GitLab Registry Login: `gitlab-registry-credentials`

---

### 3) 배포 시 특이사항

1. **CI/CD 흐름**
    
    GitLab `main` → Webhook → Jenkins → 빌드 & Docker 이미지 생성 → 레지스트리 Push → 서버 Pull & 재시작.
    
    파이프라인 스크립트: `Jenkinsfile`.
    
2. **Docker/네트워크**
- DB 컨테이너 서비스명: **`daeyeo-mysql`** (백엔드 `DB_HOST` 동일)
- Adminer 로그인: **Server=`daeyeo-mysql`**, **User=`daeyeo`**.
1. **포트 & 헬스체크**
- Backend 포트: `8082`
- Actuator 공개: `/actuator/health`, `/actuator/info`, `/actuator/prometheus`.
1. **배치/스케줄**
- Spring Batch 기본 비활성(`spring.batch.job.enabled=false`)
- 릴리즈 크론: `0 5 0 * * *` (매일 00:05).
1. **서명키 배포 경로**
- 개발: `classpath:signing-keystore.p12`
- **배포 권장**: `/etc/keys/signing-keystore.p12` (파일 마운트)
    
    ```yaml
    -v /opt/keys/signing-keystore.p12:/etc/keys/signing-keystore.p12:ro
    
    ```
    
    그리고 yml의 `path`를 파일 경로로 전환.
    
1. **보안 정리(강력 권고)**
- yml에 노출된 값들(예: `MAIL_USERNAME/PASSWORD`, `AWS 키`, `SSAFY api-key`, `jwt.secret`)은 **반드시 Jenkins Credentials/서버 환경변수**로 이전하고, yml에는 `${...}` 참조만 남길 것.

---

### 4) 주요 계정 및 프로퍼티 정의 파일 목록

| 파일 경로 | 주요 내용 |
| --- | --- |
| `backend/src/main/resources/application.yml` | DB/Redis/RabbitMQ/OAuth2/Mail/JWT/Batch/Actuator/SSAFY/S3/서명키 설정 |
| `Jenkinsfile` | CI/CD 파이프라인(빌드, 이미지 푸시, 배포) |
| `/home/ubuntu/app/docker-compose.yml` | `backend`, `daeyeo-mysql`, `adminer`(선택), `redis`, `rabbitmq` 정의 |
| `proxy/conf.d/default.conf` | (선택) Nginx 리버스 프록시 라우팅 |
| `/etc/keys/signing-keystore.p12` | 전자서명용 키스토어(배포 시 파일 마운트) |

---

## 2. 외부 서비스 정보

| 서비스명 | 용도 | 엔드포인트/도메인 | 계정/Key | 주요 설정 |
| --- | --- | --- | --- | --- |
| **Kakao OAuth2** | 소셜 로그인 | `https://kauth.kakao.com`, `https://kapi.kakao.com` | `KAKAO_CLIENT_ID` | Redirect: `{baseUrl}/login/oauth2/code/kakao`, OIDC(`userinfo`,`jwks`) |
| **SSAFY FinOpenAPI** | 계좌/이체/잔액 | Base: `https://finopenapi.ssafy.io` | `api-key`(yml 주입값), 기관코드 `00100`, 앱번호 `001` | Prefix: `/ssafy/api/v1/edu/*`, 멤버 `/v1/member` |
| **AWS S3** | 파일 업로드 | 버킷: `daeyeo-item`(us-east-1) | `AWS_ACCESS_KEY_ID/SECRET_ACCESS_KEY` | default prefix: `uploads/` |
| **SMTP(Gmail)** | 메일 발송 | `smtp.gmail.com:587` | `MAIL_USERNAME/PASSWORD` | STARTTLS, 템플릿 `classpath:mail/templates/verify-code.html` |
| **Redis** | 캐시/토큰 | `${REDIS_HOST}:${REDIS_PORT}` | - |  |
| **RabbitMQ** | 메시징 | `${RABBITMQ_HOST}:${RABBITMQ_PORT}` | - |  |
| **Adminer** | DB 웹 클라이언트 | (내부) `adminer:8080` | - | 로그인: `daeyeo-mysql` / `daeyeo` |

---

## 3. DB 덤프 파일 최신본

컨테이너에서 직접 수행(서비스명 `daeyeo-mysql` 가정):

```bash
# 덤프
docker exec -i daeyeo-mysql \
  mysqldump -u daeyeo -p --databases daeyeo \
  > /backup/daeyeo_$(date +%F).sql

# 복원
mysql -h <host> -P 3306 -u daeyeo -p daeyeo < /backup/daeyeo_YYYY-MM-DD.sql

```

(Adminer의 **Export** 기능으로도 SQL 덤프 생성 가능)

---

## 4. 시연 시나리오(요약)

1. **카카오 로그인** → `/login/oauth2/code/kakao` 콜백 확인
2. **계좌 인증(1원 송금/검증)** → `account-auth.open/check`
3. **대여 등록/결제(HOLD)** → `escrow.account-no` 로 거래 생성
4. **반납 후 정산 릴리즈** → 스케줄(`0 5 0 * * *`) 또는 API 트리거
5. **파일 업로드** → S3 버킷 `daeyeo-item`에 업로드/조회 확인
6. **모니터링** → `/actuator/health`, `/actuator/prometheus` 확인

---

### (부록) Docker Compose 스텁

```yaml
services:
  mysql:
    image: mysql:8.0
    container_name: daeyeo-mysql
    environment:
      MYSQL_DATABASE: daeyeo
      MYSQL_USER: daeyeo
      MYSQL_PASSWORD: ${DB_PASSWORD}
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
    ports: ["3306:3306"]
    volumes: ["mysql-data:/var/lib/mysql"]
    networks: ["daeyeo-net"]

  adminer:
    image: adminer
    depends_on: [mysql]
    ports: ["18080:8080"]
    networks: ["daeyeo-net"]

  backend:
    build: ./backend
    environment:
      DB_HOST: daeyeo-mysql
      DB_PORT: 3306
      DB_NAME: daeyeo
      DB_USER: daeyeo
      DB_PASSWORD: ${DB_PASSWORD}
      REDIS_HOST: ${REDIS_HOST}
      REDIS_PORT: ${REDIS_PORT}
      RABBITMQ_HOST: ${RABBITMQ_HOST}
      RABBITMQ_PORT: ${RABBITMQ_PORT}
      KAKAO_CLIENT_ID: ${KAKAO_CLIENT_ID}
      MAIL_USERNAME: ${MAIL_USERNAME}
      MAIL_PASSWORD: ${MAIL_PASSWORD}
      AWS_ACCESS_KEY_ID: ${AWS_ACCESS_KEY_ID}
      AWS_SECRET_ACCESS_KEY: ${AWS_SECRET_ACCESS_KEY}
      SIGNING_KS_PASSWORD: ${SIGNING_KS_PASSWORD}
      SIGNING_KEY_PASSWORD: ${SIGNING_KEY_PASSWORD}
      JWT_SECRET: ${JWT_SECRET}
      REDIRECT_BASE_URL: ${REDIRECT_BASE_URL}
    ports: ["8082:8082"]
    depends_on: [mysql]
    networks: ["daeyeo-net"]
    volumes:
      # 배포 시 파일 키스토어 사용 시 주석 해제
      # - /opt/keys/signing-keystore.p12:/etc/keys/signing-keystore.p12:ro

networks:
  daeyeo-net: {}

volumes:
  mysql-data: {}

```