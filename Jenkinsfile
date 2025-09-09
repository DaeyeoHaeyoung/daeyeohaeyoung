environment {
  SUBDIR     = 'backend/daeyeohaeyoung'
  IMAGE_NAME = 'sso9594/daeyeohaeyoung-api'
  IMAGE_TAG  = "${env.BRANCH_NAME}-${env.BUILD_NUMBER}"
}
stage('Docker Build & Push') {
  steps {
    withCredentials([usernamePassword(credentialsId: 'dockerhub-cred',
                                      usernameVariable: 'DOCKER_USER',
                                      passwordVariable: 'DOCKER_PWD')]) {
      sh """
        echo "$DOCKER_PWD" | docker login -u "$DOCKER_USER" --password-stdin
        docker build ${SUBDIR} -t ${IMAGE_NAME}:${IMAGE_TAG} -t ${IMAGE_NAME}:latest
        docker push ${IMAGE_NAME}:${IMAGE_TAG}
        docker push ${IMAGE_NAME}:latest
      """
    }
  }
}

stage('Deploy') {
  when { anyOf { branch 'main'; branch 'master' } }
  steps {
    sshagent (credentials: ['deploy-ssh']) {
      sh """
        set -eu
        export IMAGE=${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG}

        ssh -o StrictHostKeyChecking=no ubuntu@YOUR_SERVER_IP '
          set -eu
          cd /home/ubuntu/app
          [ -f docker-compose.yml ] || { echo "docker-compose.yml not found"; exit 2; }

          # 새 이미지 받기 (태그 재사용 대비)
          IMAGE=$IMAGE docker compose pull daeyeo-app

          # 인프라 건드리지 않고 앱만 교체
          IMAGE=$IMAGE docker compose up -d --no-deps daeyeo-app

          # 앱 컨테이너 헬스 확인
          for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
            status=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' daeyeo-app || echo none)
            if [ "$status" = "healthy" ]; then
              echo "App is healthy."
              exit 0
            fi
            echo "Waiting health... ($i)"
            sleep 5
          done
          echo "Health check failed" >&2
          exit 1
        '
      """
    }
  }
}

