pipeline {
  agent any
  options { timestamps(); ansiColor('xterm') }

  environment {
    SUBDIR      = 'backend/daeyeohaeyoung'
    IMAGE_NAME  = 'sso9594/daeyeohaeyoung-api'
    REGISTRY    = ''
    DEPLOY_USER = 'ubuntu'
    DEPLOY_HOST = 'ip-172-26-14-26'
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        script {
          def full = (env.GIT_BRANCH ?: '').replaceFirst(/^origin\//,'')
          if (!full) full = sh(returnStdout:true, script:'git rev-parse --abbrev-ref HEAD').trim()
          env.TARGET_BRANCH_FULL = full                   // e.g. release/0.0.1
          env.TARGET_BRANCH_SAFE = full.replaceAll('/', '-') // e.g. release-0.0.1
          echo "BRANCH=${env.TARGET_BRANCH_FULL}"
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
            sh label:'docker build & push', script: '''
              set -eux
              echo "$DOCKER_PWD" | docker login -u "$DOCKER_USER" --password-stdin

              export DOCKER_BUILDKIT=1
              TAG="${TARGET_BRANCH_SAFE}-${BUILD_NUMBER}"

              docker build -t ${IMAGE_NAME}:${TAG} .
              docker push  ${IMAGE_NAME}:${TAG}

              # release/*만 오므로 latest도 항상 갱신
              docker tag  ${IMAGE_NAME}:${TAG} ${IMAGE_NAME}:latest
              docker push ${IMAGE_NAME}:latest
            '''.stripIndent()
          }
        }
      }
    }

    stage('Deploy') {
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

              withEnv(["FULL_IMAGE=${img}"]) {
                sh label: 'remote deploy', script: '''
                  set -eux
                  echo "FULL_IMAGE=$FULL_IMAGE"

                  # ⬇️ 여기서 원격 bash 실행 전에 환경변수들을 '원격 쪽'에 주입
                  ssh -o StrictHostKeyChecking=no "$DEPLOY_USER@$DEPLOY_HOST" \
                    "DOCKER_USER='$DOCKER_USER' DOCKER_PWD='$DOCKER_PWD' FULL_IMAGE='$FULL_IMAGE' bash -s" <<'EOS'
                  set -eux
                  cd /home/ubuntu/app
                  [ -f docker-compose.yml ] || { echo "docker-compose.yml not found"; exit 2; }

                  echo "$DOCKER_PWD" | docker login -u "$DOCKER_USER" --password-stdin || true

                  IMAGE="$FULL_IMAGE" docker compose pull daeyeo-app
                  IMAGE="$FULL_IMAGE" docker compose up -d --no-deps daeyeo-app

                  for i in $(seq 1 12); do
                    status=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' daeyeo-app || echo none)
                    [ "$status" = "healthy" ] && { echo 'App is healthy.'; exit 0; }
                    echo "Waiting health... ($i)"; sleep 5
                  done
                  echo 'Health check failed' >&2; exit 1
              EOS
                '''.stripIndent()
              }
            }
          }
        }
      }
    }
  }
}
