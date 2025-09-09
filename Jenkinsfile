pipeline {
  agent any

  options {
    timestamps()
    ansiColor('xterm')
  }

  environment {
    SUBDIR     = 'backend/daeyeohaeyoung'
    IMAGE_NAME = 'sso9594/daeyeohaeyoung-api'
    IMAGE_TAG  = "${env.BRANCH_NAME}-${env.BUILD_NUMBER}"
    REGISTRY   = '' // 도커허브면 공란(또는 'docker.io')
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        sh 'git rev-parse --short HEAD'
      }
    }

    stage('Docker Build & Push') {
      steps {
        dir("${SUBDIR}") {
          withCredentials([usernamePassword(
            credentialsId: 'dockerhub-cred',
            usernameVariable: 'DOCKER_USER',
            passwordVariable: 'DOCKER_PWD'
          )]) {
            sh """
              set -euxo pipefail
              echo "$DOCKER_PWD" | docker login -u "$DOCKER_USER" --password-stdin

              export DOCKER_BUILDKIT=1
              # 브랜치-빌드넘버 태그로 빌드
              docker build -t ${IMAGE_NAME}:${IMAGE_TAG} .

              # develop/feature도 자신의 태그로는 푸시
              docker push ${IMAGE_NAME}:${IMAGE_TAG}

              # release에서만 latest 추가 푸시
              if [ "${env.BRANCH_NAME}" = "release" ]; then
                docker tag ${IMAGE_NAME}:${IMAGE_TAG} ${IMAGE_NAME}:latest
                docker push ${IMAGE_NAME}:latest
              fi
            """
          }
        }
      }
    }

    stage('Deploy (release only)') {
      when { branch 'release' }
      steps {
        sshagent (credentials: ['deploy-ssh']) {
          withCredentials([usernamePassword(
            credentialsId: 'dockerhub-cred',
            usernameVariable: 'DOCKER_USER',
            passwordVariable: 'DOCKER_PWD'
          )]) {
            script {
              // 도커허브면 REGISTRY 공란 유지
              def FULL_IMAGE = (env.REGISTRY?.trim()) ? "${env.REGISTRY}/${env.IMAGE_NAME}:${env.IMAGE_TAG}"
                                                      : "${env.IMAGE_NAME}:${env.IMAGE_TAG}"

              sh """
                set -euxo pipefail

                ssh -o StrictHostKeyChecking=no ubuntu@YOUR_SERVER_IP "
                  set -euxo pipefail
                  cd /home/ubuntu/app
                  [ -f docker-compose.yml ] || { echo 'docker-compose.yml not found'; exit 2; }

                  # 원격 레지스트리 로그인(프라이빗/레이트리밋 대비)
                  echo \\"$DOCKER_PWD\\" | docker login -u \\"$DOCKER_USER\\" --password-stdin || true

                  # compose 파일에서 image: \${IMAGE:-sso9594/daeyeohaeyoung-api:latest} 사용 가정
                  IMAGE='${FULL_IMAGE}' docker compose pull daeyeo-app
                  IMAGE='${FULL_IMAGE}' docker compose up -d --no-deps daeyeo-app

                  # 컨테이너 healthcheck 대기 (compose에 healthcheck 정의 필요)
                  # container_name: daeyeo-app 가정
                  for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
                    status=\$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' daeyeo-app || echo none)
                    if [ "\$status" = "healthy" ]; then
                      echo 'App is healthy.'
                      exit 0
                    fi
                    echo "Waiting health... (\$i)"
                    sleep 5
                  done
                  echo 'Health check failed' >&2
                  exit 1
                "
              """
            }
          }
        }
      }
    }
  }
}