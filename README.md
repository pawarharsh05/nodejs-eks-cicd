# Node.js EKS CI/CD

A containerized Express service deployed to Amazon EKS using GitHub Actions, Amazon ECR, and Helm. The repository separates continuous integration from the manually confirmed AWS deployment workflow.

## Delivery flow

1. A push or pull request targeting main runs the CI workflow.
2. CI installs the locked npm dependencies, runs HTTP endpoint tests, builds the Docker image, smoke-tests the running container, and validates the Helm chart.
3. A maintainer manually starts the deployment workflow and confirms the target AWS account and cluster.
4. GitHub Actions authenticates to AWS through OIDC using the AWS_ROLE_ARN repository secret.
5. The workflow builds and pushes an image tagged with the Git commit SHA and embeds that revision in the image.
6. Helm upgrades the EKS release and Kubernetes verifies rollout status.

## Application endpoints

- GET / — application welcome response.
- GET /health — HTTP 200 JSON liveness response used by the Docker health check and Kubernetes startup/liveness probes.
- GET /ready — HTTP 200 JSON readiness response used by the Kubernetes readiness probe to control service traffic.
- GET /version — package version and immutable Git commit used to build the image.

The readiness endpoint currently reports that the process is ready to receive traffic. Add dependency checks there if the service later depends on a database, queue, or other service before it can serve requests.

The application also sends baseline security headers and disables the Express `X-Powered-By` header. The `/version` endpoint returns `unknown` as the commit when the application is run locally without build metadata.

The Express server listens on port 3000 by default. Set PORT to override the application listener.

## Run locally

Requires Node.js 20 or later.

    npm ci
    npm test
    npm start

Open http://localhost:3000, http://localhost:3000/health, http://localhost:3000/ready, and http://localhost:3000/version.

## Build and run the container

    docker build --build-arg GIT_COMMIT="$(git rev-parse HEAD)" -t nodejs-eks-cicd:local .
    docker run --rm -p 3000:3000 nodejs-eks-cicd:local

The image installs locked production dependencies, runs as the non-root node user, includes a Docker health check, and stores the source revision in the OCI image metadata and GIT_COMMIT environment variable. The `.dockerignore` file excludes development-only files and local configuration from the build context.

## Kubernetes configuration

The Helm chart is in helm/node-app.

| Setting | Default | Purpose |
|---|---:|---|
| replicaCount | 2 | Number of application pods when autoscaling is disabled |
| resources.requests | 100m CPU / 128Mi | Scheduler reservation |
| resources.limits | 500m CPU / 256Mi | Container resource ceiling |
| startupProbe | /health | Allows the application to start before liveness checks begin |
| livenessProbe | /health | Restarts an unhealthy container |
| readinessProbe | /ready | Controls when a pod receives service traffic |
| topologySpreadConstraints | enabled | Encourages replicas to spread across availability zones |
| autoscaling.enabled | false | Enables optional CPU-based HPA |
| podDisruptionBudget.enabled | true | Protects one available pod during voluntary disruptions |

Autoscaling requires Metrics Server in the cluster. Keep at least two replicas when using the default PodDisruptionBudget. The zone spread constraint uses `ScheduleAnyway`, so it does not block scheduling when only one eligible zone is available.

## AWS deployment configuration

The workflow is manual-only and requires the AWS_ROLE_ARN Actions secret. Its account ID, region, ECR repository, and EKS cluster are configured in .github/workflows/cicd.yml; verify these values before running it.

Use an IAM role trusted through GitHub Actions OIDC and scope its trust policy to this repository and the intended branch. The role needs only the ECR push, EKS discovery, and Kubernetes deployment access required by the workflow. Do not store long-lived AWS access keys, kubeconfig files, or private keys in the repository.

## Repository layout

    .
    ├── .dockerignore
    ├── .github/
    │   ├── dependabot.yml
    │   └── workflows/
    │       ├── ci.yml
    │       └── cicd.yml
    ├── docs/operations.md
    ├── helm/node-app/
    │   ├── templates/
    │   └── values.yaml
    ├── src/app.js
    ├── test/app.test.js
    ├── Dockerfile
    ├── package.json
    └── package-lock.json

## Operations

See docs/operations.md for deployment prerequisites, rollout verification, rollback, scaling, startup probes, image traceability, and incident troubleshooting.
