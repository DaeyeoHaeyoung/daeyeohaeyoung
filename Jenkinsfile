pipeline {
  agent any

  options {
    timestamps()
    ansiColor('xterm')
  }

  parameters {
    string(name: 'BRANCH_OVERRIDE', defaultValue: '', description: '빌드할 브랜치명 (비우면 자동 감지)')
    booleanParam(name: 'FORCE_DEPLOY', defaultValue: false, description: '릴리스가 아니어도 배포 강행')
  }

  environment {
    SUBDIR      = 'backend/daeyeohaeyoung'
    IMAGE_NAME  = 'sso9594/daeyeohaeyoung-api'
    REGISTRY    = ''
    DEPLOY_USER = 'ubuntu'
    DEPLOY_HOST = '1.2.3.4'   // ← 실제 SSH 접속 가능한 IP/도메인으로 교체
  }

  stages {

    stage('Checkout') {
      steps {
        checkout scm
        script {
          // 1) 파라미터가 있으면 우선
          def full = params.BRANCH_OVERRIDE?.trim()

          // 2) GitLab 이벤트로부터 감지
          if (!full && env.gitlabActionType == 'PUSH')  { full = env.gitlabBranch }
          if (!full && env.gitlabActionType == 'MERGE') { full = env.gitlabTargetBranch }

          // 3) 일반 fallback
          if (!full) full = (env.GIT_BRANCH ?: '').replaceFirst(/^origin\//, '')
          if (!full) full = sh(returnStdout: true, script: 'git rev-parse --abbrev-ref HEAD').trim()

          env.TARGET_BRANCH_FULL = full                        // e.g. release/0.0.1
          env.TARGET_BRANCH_SAFE = full.replaceAll('/', '-')   // e.g. release-0.0.1
          env.IS_RELEASE = full?.startsWith('release/') ? 'true' : 'false'

          echo "gitlabActionType=${env.gitlabActionType}"
          echo "gitlabBranch=${env.gitlabBranch}, gitlabTargetBranch=${env.gitlabTargetBranch}"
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

              # 릴리스거나, 강제 배포면 latest도 발행
              if [ "${IS_RELEASE}" = "true" ] || [ "${FORCE_DEPLOY}" = "true" ]; then
                docker tag  ${IMAGE_NAME}:${TAG} ${IMAGE_NAME}:latest
                docker push ${IMAGE_NAME}:latest
              fi
            '''.stripIndent()
          }
        }
      }
    }

    stage('Deploy') {
      when { anyOf {
        expression { env.IS_RELEASE == 'true' }
        expression { params.FORCE_DEPLOY == true }
      } }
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

                  # 원격 스크립트를 heredoc으로 전달 (stripIndent로 좌측정렬 보장)
                  FULL_IMAGE="$FULL_IMAGE" \
                  ssh -o StrictHostKeyChecking=no "$DEPLOY_USER@$DEPLOY_HOST" 'bash -s' <<'EOS'
                  set -eux
                  cd /home/ubuntu/app
                  [ -f docker-compose.yml ] || { echo "docker-compose.yml not found"; exit 2; }

                  echo "$DOCKER_PWD" | docker login -u "$DOCKER_USER" --password-stdin || true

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
                '''.stripIndent()
              }
            }
          }
        }
      }
    }

  }
}