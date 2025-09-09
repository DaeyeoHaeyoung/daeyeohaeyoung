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

  stage('Checkout') {
    steps {
      checkout scm
      script {
        // 예: release/0.0.1
        def full = params.BRANCH_OVERRIDE?.trim()
        if (!full) full = (env.GIT_BRANCH ?: '').replaceFirst(/^origin\//, '')
        if (!full) full = sh(returnStdout: true, script: 'git rev-parse --abbrev-ref HEAD').trim()

        env.TARGET_BRANCH_FULL = full                   // release/0.0.1
        env.TARGET_BRANCH_SAFE = full.replaceAll('/', '-') // release-0.0.1 (도커 태그용)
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
          withCredentials([usernamePassword(credentialsId: 'dockerhub-cred',
            usernameVariable: 'DOCKER_USER', passwordVariable: 'DOCKER_PWD')]) {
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
          withCredentials([usernamePassword(credentialsId: 'dockerhub-cred',
            usernameVariable: 'DOCKER_USER', passwordVariable: 'DOCKER_PWD')]) {
            script {
              def TAG = "${env.TARGET_BRANCH_SAFE}-${env.BUILD_NUMBER}"
              def FULL_IMAGE = (env.REGISTRY?.trim())
                ? "${env.REGISTRY}/${env.IMAGE_NAME}:${TAG}"
                : "${env.IMAGE_NAME}:${TAG}"

              sh label: 'remote deploy', script: '''
                set -eux
                ssh -o StrictHostKeyChecking=no ubuntu@YOUR_SERVER_IP "
                  set -eux
                  cd /home/ubuntu/app
                  [ -f docker-compose.yml ] || { echo 'docker-compose.yml not found'; exit 2; }

                  echo \\"$DOCKER_PWD\\" | docker login -u \\"$DOCKER_USER\\" --password-stdin || true

                  IMAGE='\''''' + FULL_IMAGE + ''''\'' docker compose pull daeyeo-app
                  IMAGE='\''''' + FULL_IMAGE + ''''\'' docker compose up -d --no-deps daeyeo-app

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
                "
              '''
            }
          }
        }
      }
    }
  }
}