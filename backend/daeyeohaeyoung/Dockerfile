# ---------- build stage ----------
FROM eclipse-temurin:17-jdk AS build
WORKDIR /app

# 소스 복사 (Gradle 캐시 최적화가 필요하면 wrapper/gradle 파일만 먼저 복사→의존성 프리페치도 가능)
COPY . .

# 권한 및 빌드
RUN chmod +x ./gradlew || true
# 테스트는 생략(원하면 -x test 제거)
RUN ./gradlew clean bootJar -x test --no-daemon

# 산출물(app.jar)로 정규화
RUN set -eux; \
    JAR="$(ls build/libs/*-SNAPSHOT.jar 2>/dev/null || ls build/libs/*.jar | grep -v 'plain' | head -n1)"; \
    echo "Using JAR: ${JAR}"; \
    cp "${JAR}" /app/app.jar

# ---------- runtime stage ----------
FROM eclipse-temurin:17-jre-alpine AS runtime
WORKDIR /app

# compose에서 healthcheck: curl 사용 시 필요
RUN apk add --no-cache curl

COPY --from=build /app/app.jar /app/app.jar

ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0"
EXPOSE 8082

# (선택) 컨테이너 자체 healthcheck를 Dockerfile에 넣고 싶다면 주석 해제
# HEALTHCHECK --interval=30s --timeout=3s --retries=5 CMD curl -fsS http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["sh","-c","java $JAVA_OPTS -jar /app/app.jar"]