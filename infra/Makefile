# 기본 설정
COMPOSE=docker compose
SERVICES=daeyeo-app daeyeo-mysql mysqld-exporter daeyeo-adminer daeyeo-redis fluent-bit prometheus grafana loki

# 서비스별 compose 파일 매핑
COMPOSE_FILES_daeyeo-app=-f daeyeo-app.yml
COMPOSE_FILES_daeyeo-mysql=-f daeyeo-mysql.yml
COMPOSE_FILES_mysqld-exporter=-f mysqld-exporter.yml
COMPOSE_FILES_daeyeo-adminer=-f daeyeo-adminer.yml
COMPOSE_FILES_daeyeo-redis=-f daeyeo-redis.yml
COMPOSE_FILES_fluent-bit=-f fluent-bit.yml
COMPOSE_FILES_prometheus=-f prometheus.yml
COMPOSE_FILES_grafana=-f grafana.yml
COMPOSE_FILES_loki=-f loki.yml

# -----------------------
# 공통 타겟
# -----------------------
# 전체 서비스 실행
up:
	$(COMPOSE) $(foreach service,$(SERVICES),$(COMPOSE_FILES_$(service))) up -d

# 전체 서비스 종료
down:
	$(COMPOSE) $(foreach service,$(SERVICES),$(COMPOSE_FILES_$(service))) down

# 전체 로그 보기
logs:
	$(COMPOSE) $(foreach service,$(SERVICES),$(COMPOSE_FILES_$(service))) logs -f

# -----------------------
# 서비스별 타겟
# -----------------------
# up-서비스명: 서비스 실행
$(foreach service,$(SERVICES),up-$(service)):
	$(COMPOSE) $(COMPOSE_FILES_$(@:up-%=%)) up -d

# down-서비스명: 서비스 종료
$(foreach service,$(SERVICES),down-$(service)):
	$(COMPOSE) $(COMPOSE_FILES_$(@:down-%=%)) down

# logs-서비스명: 서비스 로그 보기
$(foreach service,$(SERVICES),logs-$(service)):
	$(COMPOSE) $(COMPOSE_FILES_$(@:logs-%=%)) logs -f

# restart-서비스명: 서비스 재시작
$(foreach service,$(SERVICES),restart-$(service)):
	$(COMPOSE) $(COMPOSE_FILES_$(@:restart-%=%)) restart
