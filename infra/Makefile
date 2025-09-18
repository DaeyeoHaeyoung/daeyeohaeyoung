COMPOSE=docker compose

# 전체 서비스 실행
up:
	$(COMPOSE) \
		-f docker/daeyeo-mysql.yml \
		-f docker/daeyeo-redis.yml \
		-f docker/daeyeo-app.yml \
		-f docker/mysqld-exporter.yml \
		-f docker/daeyeo-adminer.yml \
		-f docker/fluent-bit.yml \
		-f docker/prometheus.yml \
		-f docker/grafana.yml \
		-f docker/loki.yml up -d \
		-f docker/rabbitmq.yml up -d

up-local:
	$(COMPOSE) \
		-f docker/daeyeo-mysql.yml \
		-f docker/daeyeo-adminer.yml \
		-f docker/daeyeo-redis.yml \
		-f docker/rabbitmq.yml up -d

# 전체 서비스 종료
down:
	$(COMPOSE) \
		-f docker/daeyeo-mysql.yml \
		-f docker/daeyeo-redis.yml \
		-f docker/daeyeo-app.yml \
		-f docker/mysqld-exporter.yml \
		-f docker/daeyeo-adminer.yml \
		-f docker/fluent-bit.yml \
		-f docker/prometheus.yml \
		-f docker/grafana.yml \
		-f docker/loki.yml down \
		-f docker/rabbitmq.yml down

down-local:
	$(COMPOSE) \
		-f docker/daeyeo-mysql.yml \
		-f docker/daeyeo-adminer.yml \
		-f docker/daeyeo-redis.yml \
		-f docker/rabbitmq.yml down

# 전체 로그 보기
logs:
	$(COMPOSE) \
		-f docker/daeyeo-mysql.yml \
		-f docker/daeyeo-redis.yml \
		-f docker/daeyeo-app.yml \
		-f docker/mysqld-exporter.yml \
		-f docker/daeyeo-adminer.yml \
		-f docker/fluent-bit.yml \
		-f docker/prometheus.yml \
		-f docker/grafana.yml \
		-f docker/loki.yml logs -f \
		-f docker/rabbitmq.yml logs -f

# 개별 서비스 실행
up-app:
	$(COMPOSE) -f docker/daeyeo-app.yml up -d

up-mysql:
	$(COMPOSE) -f docker/daeyeo-mysql.yml up -d

up-redis:
	$(COMPOSE) -f docker/daeyeo-redis.yml up -d

up-grafana:
	$(COMPOSE) -f docker/grafana.yml up -d

up-rabbitmq:
	$(COMPOSE) -f docker/rabbitmq.yml up -d

# 개별 서비스 종료
down-app:
	$(COMPOSE) -f docker/daeyeo-app.yml down

down-mysql:
	$(COMPOSE) -f docker/daeyeo-mysql.yml down

down-redis:
	$(COMPOSE) -f docker/daeyeo-redis.yml down

down-grafana:
	$(COMPOSE) -f docker/grafana.yml down

down-rabbitmq:
	$(COMPOSE) -f docker/rabbitmq.yml down

# 개별 서비스 로그
logs-app:
	$(COMPOSE) -f docker/daeyeo-app.yml logs -f

logs-mysql:
	$(COMPOSE) -f docker/daeyeo-mysql.yml logs -f

logs-redis:
	$(COMPOSE) -f docker/daeyeo-redis.yml logs -f

logs-grafana:
	$(COMPOSE) -f docker/grafana.yml logs -f

logs-rabbitmq:
	$(COMPOSE) -f docker/rabbitmq.yml logs -f