pipeline {
  agent any

  options {
    timestamps()
    ansiColor('xterm')
  }

  parameters {
    // 수동 빌드 시 브랜치 지정하고 싶으면 사용 (선택)
    string(name: 'BRANCH_OVERRIDE', defaultValue: '', description: '빌드할 브랜치명 명시 (비우면 현재 체크아웃된 브랜치 사용)')
  }

  environment {
    SUBDIR     = 'backend/daeyeohaeyoung'
    IMAGE_NAME = 'sso9594/daeyeohaeyoung-api'
    IMAGE_TAG  = "${env.BUILD_NUMBER}"                 // 단일 잡이면 BRANCH_NAME 대신 빌드번호만 써도 OK
    REGISTRY   = ''                                    // Docker Hub면 공란(또는 docker.io)
  }

  stages {
    stage('Checkout') {
      steps {
        // Pipeline script from SCM 인 경우엔 아래가 자동으로 들어오기도 함
        checkout scm

        script {
          // 1) 우선순위: 사용자가 매개변수로 지정 → Git 플러그인 변수 → 실제 Git에서 추출
          def guessed = params.BRANCH_OVERRIDE?.trim()
          if (!guessed) {
            // GIT_BRANCH 예: origin/release
            guessed = (env.GIT_BRANCH ?: '').tokenize('/').last()
          }
          if (!guessed) {
            guessed = sh(returnStdout: true, script: 'git rev-parse --abbrev-ref HEAD').trim()
          }
          env.TARGET_BRANCH = guessed
          echo "TARGET_BRANCH = ${env.TARGET_BRANCH}"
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
            sh """
              set -euxo pipefail

              echo "$DOCKER_PWD" | docker login -u "$DOCKER_USER" --password-stdin

              export DOCKER_BUILDKIT=1
              # 태그: <브랜치>-<빌드번호>
              TAG="\${TARGET_BRANCH}-${BUILD_NUMBER}"

              docker build -t ${IMAGE_NAME}:\$TAG .

              # 항상 브랜치 태그는 푸시
              docker push ${IMAGE_NAME}:\$TAG

              # release 브랜치에서만 latest 추가 푸시
              if [ "\${TARGET_BRANCH}" = "release" ]; then
                docker tag ${IMAGE_NAME}:\$TAG ${IMAGE_NAME}:latest
                docker push ${IMAGE_NAME}:latest
              fi
            """
          }
        }
      }
    }

    stage('Deploy (release only)') {
      when {
        expression { env.TARGET_BRANCH == 'release' }
      }
      steps {
        sshagent (credentials: ['deploy-ssh']) {
          withCredentials([usernamePassword(
            credentialsId: 'dockerhub-cred',
            usernameVariable: 'DOCKER_USER',
            passwordVariable: 'DOCKER_PWD'
          )]) {
            script {
              // 풀 이미지 (도커허브면 REGISTRY 공란)
              def TAG = "${env.TARGET_BRANCH}-${env.BUILD_NUMBER}"
              def FULL_IMAGE = (env.REGISTRY?.trim())
                                ? "${env.REGISTRY}/${env.IMAGE_NAME}:${TAG}"
                                : "${env.IMAGE_NAME}:${TAG}"

              sh """
                set -euxo pipefail

                ssh -o StrictHostKeyChecking=no ubuntu@YOUR_SERVER_IP "
                  set -euxo pipefail
                  cd /home/ubuntu/app
                  [ -f docker-compose.yml ] || { echo 'docker-compose.yml not found'; exit 2; }

                  echo \\"$DOCKER_PWD\\" | docker login -u \\"$DOCKER_USER\\" --password-stdin || true

                  # compose 파일에 image: \${IMAGE:-sso9594/daeyeohaeyoung-api:latest} 가정
                  IMAGE='${FULL_IMAGE}' docker compose pull daeyeo-app
                  IMAGE='${FULL_IMAGE}' docker compose up -d --no-deps daeyeo-app

                  # 컨테이너 이름 고정되어 있어야 함: container_name: daeyeo-app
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