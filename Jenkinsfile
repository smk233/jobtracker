
pipeline {
    agent any

    options {
        timestamps()
    }

    environment {
        REPO_URL = 'https://github.com/smk233/jobtracker.git'
    }

    stages {

        stage('Checkout') {
            steps {
                git branch: 'main',
                    url: "${REPO_URL}"
            }
        }

        stage('Backend Dependencies') {
            steps {
                dir('backend') {
                    sh 'npm install'
                }
            }
        }

        stage('Backend Tests') {
            steps {
                dir('backend') {
                    sh 'npm test'
                }
            }
        }

        stage('Frontend Dependencies') {
            steps {
                dir('frontend') {
                    sh 'npm ci'
                }
            }
        }

        stage('Frontend Build') {
            steps {
                dir('frontend') {
            sh 'VITE_API_URL=/api npm run build'                }
            }
        }
        
stage('Docker Build') {
    steps {
        sh '''
            echo "Building JobTrack Backend Image"

            docker build \
                -t jobtrack-backend:${BUILD_NUMBER} \
                ./backend

            echo "Building JobTrack Frontend Image"

            docker build \
                --build-arg VITE_API_URL=/api \
                -t jobtrack-frontend:${BUILD_NUMBER} \
                ./frontend

            echo "Docker images built successfully"

            docker images | grep jobtrack
        '''
    }
}

stage('Docker Hub Push') {
    steps {
        withCredentials([
            usernamePassword(
                credentialsId: 'dockerhub-credentials',
                usernameVariable: 'DOCKER_USER',
                passwordVariable: 'DOCKER_TOKEN'
            )
        ]) {
            sh '''
                set +x

                echo "$DOCKER_TOKEN" | docker login \
                    -u "$DOCKER_USER" --password-stdin

                docker tag jobtrack-backend:${BUILD_NUMBER} \
                    ${DOCKER_USER}/jobtrack-backend:${BUILD_NUMBER}

                docker tag jobtrack-frontend:${BUILD_NUMBER} \
                    ${DOCKER_USER}/jobtrack-frontend:${BUILD_NUMBER}

                docker push ${DOCKER_USER}/jobtrack-backend:${BUILD_NUMBER}
                docker push ${DOCKER_USER}/jobtrack-frontend:${BUILD_NUMBER}

                docker logout
            '''
        }
    }
}


    }

    post {
        success {
            echo 'JobTrack CI completed successfully!'
        }

        failure {
            echo 'JobTrack CI failed. Check the console output.'
        }
    }
}
