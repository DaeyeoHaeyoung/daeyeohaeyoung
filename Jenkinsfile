pipeline {
  agent any

  options {
    timestamps()
    ansiColor('xterm')
  }

  parameters {
    string(name: 'BRANCH_OVERRIDE', defaultValue: '', description: '빌드할 브랜치명 (비우면 자동 감지)')
  }

    environment {
      SUBDIR      = 'backend/daeyeohaeyoung'
      IMAGE_NAME  = 'sso9594/daeyeohaeyoung-api'
      REGISTRY    = ''
      DEPLOY_USER = 'ubuntu'           // 배포 서버 SSH 유저
      DEPLOY_HOST = 'ip-172-26-14-26'          // ← 여기에 실제 서버 IP 또는 도메인!
}

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        script {
          // 전체 브랜치명 감지 (예: release/0.0.1, merge-requests/5 등)
          def full = params.BRANCH_OVERRIDE?.trim()
          if (!full) full = (env.GIT_BRANCH ?: '').replaceFirst(/^origin\//, '')
          if (!full) full = sh(returnStdout: true, script: 'git rev-parse --abbrev-ref HEAD').trim()

          env.TARGET_BRANCH_FULL = full                        // e.g. release/0.0.1
          env.TARGET_BRANCH_SAFE = full.replaceAll('/', '-')   // e.g. release-0.0.1
          env.IS_RELEASE = full.startsWith('release/') ? 'true' : 'false'

          echo "TARGET_BRANCH_FULL = ${env.TARGET_BRANCH_FULL}"
          echo "TARGET_BRANCH_SAFE = ${env.TARGET_BRANCH_SAFE}"
          echo "IS_RELEASE         = ${env.IS_RELEASE}"
        }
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
            sh label: 'docker build & push', script: '''
              set -eux
              echo "$DOCKER_PWD" | docker login -u "$DOCKER_USER" --password-stdin

              export DOCKER_BUILDKIT=1
              TAG="${TARGET_BRANCH_SAFE}-${BUILD_NUMBER}"

              docker build -t ${IMAGE_NAME}:${TAG} .
              docker push  ${IMAGE_NAME}:${TAG}

              if [ "${IS_RELEASE}" = "true" ]; then
                docker tag  ${IMAGE_NAME}:${TAG} ${IMAGE_NAME}:latest
                docker push ${IMAGE_NAME}:latest
              fi
            '''
          }
        }
      }
    }

    stage('Deploy (release only)') {
      when { expression { env.IS_RELEASE == 'true' } }
      steps {
        sshagent (credentials: ['deploy-ssh']) {
          withCredentials([usernamePassword(
            credentialsId: 'dockerhub-cred',
            usernameVariable: 'DOCKER_USER',
            passwordVariable: 'DOCKER_PWD'
          )]) {
            script {
              def TAG = "${env.TARGET_BRANCH_SAFE}-${env.BUILD_NUMBER}"
              def img = (env.REGISTRY?.trim())
                ? "${env.REGISTRY}/${env.IMAGE_NAME}:${TAG}"
                : "${env.IMAGE_NAME}:${TAG}"

              // ⬇️ FULL_IMAGE를 쉘 환경으로 주입
              withEnv(["FULL_IMAGE=${img}"]) {
                sh label: 'remote deploy', script: '''
                  set -eux
                  echo "FULL_IMAGE=$FULL_IMAGE"

                  # 로컬에서 환경변수 세팅 후 ssh 실행 → 원격 쉘에 FULL_IMAGE 전달됨
                  FULL_IMAGE="$FULL_IMAGE" \
                  ssh -o StrictHostKeyChecking=no "$DEPLOY_USER@$DEPLOY_HOST" 'bash -s' <<'EOS'
                  set -eux
                  cd /home/ubuntu/app
                  [ -f docker-compose.yml ] || { echo "docker-compose.yml not found"; exit 2; }

                  echo "$DOCKER_PWD" | docker login -u "$DOCKER_USER" --password-stdin || true

                  # compose에서 image: "${IMAGE:-...}" 대신 우리가 넘긴 FULL_IMAGE를 그대로 사용
                  IMAGE="$FULL_IMAGE" docker compose pull daeyeo-app
                  IMAGE="$FULL_IMAGE" docker compose up -d --no-deps daeyeo-app

                  for i in $(seq 1 12); do
                    status=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' daeyeo-app || echo none)
                    if [ "$status" = "healthy" ]; then
                      echo 'App is healthy.'
                      exit 0
                    fi
                    echo "Waiting health... ($i)"
                    sleep 5
                  done
                  echo 'Health check failed' >&2
                  exit 1
    EOS
                '''
              }
            }
          }
        }
      }
    }

  }
}