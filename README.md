# Node.js EKS CI/CD

An automated deployment example for a containerized Express service on Amazon EKS. GitHub Actions builds the Docker image, publishes it to Amazon ECR, configures access to EKS, and deploys the Helm chart.

## Delivery flow

1. A push to `main` starts the GitHub Actions workflow.
2. GitHub Actions authenticates to AWS using OIDC and the configured IAM role.
3. The workflow logs in to Amazon ECR, builds the application image, and pushes it.
4. The workflow updates the EKS kubeconfig and deploys the Helm chart.
5. A rollout check verifies the Kubernetes deployment.

## Application

The Express service listens on port `3000`.

- `GET /` — basic application response.
- `GET /health` — health-check response.

## Required GitHub configuration

Configure the repository secret:

- `AWS_ROLE_ARN` — IAM role trusted for GitHub Actions OIDC.

The IAM role trust policy should scope access to this repository and the intended branch. The role needs only the ECR push and EKS deployment permissions required by this workflow.

The workflow currently defines the AWS region, ECR repository, and EKS cluster in `.github/workflows/cicd.yml`. Verify those values against the target AWS account before enabling deployment.

## Run locally

```bash
npm ci
npm start
```

## Build the image

```bash
docker build -t nodejs-eks-cicd .
docker run --rm -p 3000:3000 nodejs-eks-cicd
```

## Repository structure

```text
.
├── src/app.js
├── package.json
├── package-lock.json
├── Dockerfile
├── helm/node-app/
└── .github/workflows/cicd.yml
```

## Production hardening opportunities

- Prefer immutable image tags based on the Git commit SHA instead of deploying only `latest`.
- Pin third-party GitHub Actions to verified commit SHAs.
- Add automated tests and container vulnerability scanning before deployment.
- Use a dedicated least-privilege IAM role and review the EKS access configuration regularly.

Never commit AWS credentials, private keys, or kubeconfig files.
