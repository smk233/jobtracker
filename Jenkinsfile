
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
                    sh 'npm run build'
                }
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
                -t jobtrack-frontend:${BUILD_NUMBER} \
                ./frontend

            echo "Docker images built successfully"

            docker images | grep jobtrack
        '''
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
