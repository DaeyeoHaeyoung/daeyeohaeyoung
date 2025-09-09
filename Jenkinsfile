pipeline {
  agent any

  options {
    timestamps()
    ansiColor('xterm')   // AnsiColor 플러그인 설치되어 있어야 합니다
  }

  parameters {
    string(name: 'BRANCH_OVERRIDE', defaultValue: '', description: '빌드할 브랜치명 (비우면 자동 감지)')
  }

  environment {
    SUBDIR     = 'backend/daeyeohaeyoung'
    IMAGE_NAME = 'sso9594/daeyeohaeyoung-api'
    REGISTRY   = ''   // Docker Hub면 공란 OK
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
              def FULL_IMAGE = (env.REGISTRY?.trim())
                                ? "${env.REGISTRY}/${env.IMAGE_NAME}:${TAG}"
                                : "${env.IMAGE_NAME}:${TAG}"

              // HEREDOC 사용: Groovy 보간은 FULL_IMAGE만 하고, 나머지 쉘 변수는 \$로 이스케이프
              sh label: 'remote deploy', script: """
                set -eux

                # 원격에서 사용할 이미지 값을 환경변수로 넘김
                IMAGE='${FULL_IMAGE}' \\
                ssh -o StrictHostKeyChecking=no ubuntu@YOUR_SERVER_IP 'bash -s' <<'EOS'
                set -eux
                cd /home/ubuntu/app
                [ -f docker-compose.yml ] || { echo "docker-compose.yml not found"; exit 2; }

                echo "\$DOCKER_PWD" | docker login -u "\$DOCKER_USER" --password-stdin || true

                IMAGE="\$IMAGE" docker compose pull daeyeo-app
                IMAGE="\$IMAGE" docker compose up -d --no-deps daeyeo-app

                for i in \$(seq 1 12); do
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
EOS
              """
            }
          }
        }
      }
    }
  }
}