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
		-f docker/loki.yml \
		-f docker/kafka-connect.yml up -d

up-local:
	$(COMPOSE) \
		-f docker/daeyeo-mysql.yml \
		-f docker/daeyeo-redis.yml \
		-f docker/daeyeo-adminer.yml \
		-f docker/kafka-connect.yml \
		-f docker/elasticsearch-kibana.yml up -d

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
		-f docker/loki.yml \
		-f docker/kafka-connect.yml down

down-local:
	$(COMPOSE) \
		-f docker/daeyeo-mysql.yml \
		-f docker/daeyeo-redis.yml \
		-f docker/daeyeo-adminer.yml \
		-f docker/elasticsearch-kibana.yml \
		-f docker/kafka-connect.yml down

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
		-f docker/loki.yml \
	        -f docker/kafka-connect.yml logs -f

# 개별 서비스 실행
up-app:
	$(COMPOSE) -f docker/daeyeo-app.yml up -d

up-mysql:
	$(COMPOSE) -f docker/daeyeo-mysql.yml up -d

up-redis:
	$(COMPOSE) -f docker/daeyeo-redis.yml up -d

up-grafana:
	$(COMPOSE) -f docker/grafana.yml up -d

up-kafka:
	$(COMPOSE) -f docker/kafka-connect.yml up -d

# 개별 서비스 종료
down-app:
	$(COMPOSE) -f docker/daeyeo-app.yml down

down-mysql:
	$(COMPOSE) -f docker/daeyeo-mysql.yml down

down-redis:
	$(COMPOSE) -f docker/daeyeo-redis.yml down

down-grafana:
	$(COMPOSE) -f docker/grafana.yml down

down-kafka:
	$(COMPOSE) -f docker/kafka-connect.yml down

# 개별 서비스 로그
logs-app:
	$(COMPOSE) -f docker/daeyeo-mysql.yml -f docker/daeyeo-app.yml logs -f

logs-mysql:
	$(COMPOSE) -f docker/daeyeo-mysql.yml logs -f

logs-redis:
	$(COMPOSE) -f docker/daeyeo-redis.yml logs -f

logs-grafana:
	$(COMPOSE) -f docker/grafana.yml logs -f

logs-kafka:
	$(COMPOSE) -f docker/kafka-connect.yml logs -f