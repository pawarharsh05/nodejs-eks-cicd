# Operations Guide

## Deployment prerequisites

Before running the manual deployment workflow, verify all of the following:

- The ECR repository named in the deployment workflow exists in the configured AWS account and region.
- The EKS cluster named in the workflow exists and is reachable.
- The AWS_ROLE_ARN Actions secret points to an IAM role trusted for this repository.
- The role can authenticate to ECR, push images, describe the EKS cluster, and obtain the Kubernetes permissions required to update the release.
- The EKS access entry or RBAC mapping grants the deployment role access to the target namespace.
- The role trust policy is restricted to this repository and the intended branch. Prefer GitHub Actions OIDC over long-lived AWS access keys.

The account ID, region, ECR repository, and cluster name are currently configured in the deployment workflow. Review them before a deployment.

## Run a deployment

1. Open Actions in the GitHub repository.
2. Select the Node.js EKS CI/CD workflow.
3. Choose Run workflow on the intended branch.
4. Review the target AWS account, region, ECR repository, and EKS cluster.
5. Enable the confirmation input only after the target has been verified.
6. Start the workflow and review the build, push, Helm upgrade, and rollout steps.

The workflow tags the image with the Git commit SHA. Use that immutable tag when identifying a deployed release.

## Verify the release

    kubectl get deployment node-app
    kubectl get pods -l app=node-app
    kubectl get service node-app
    kubectl rollout status deployment/node-app
    kubectl logs deployment/node-app --tail=100

The liveness and readiness probes use GET /health. A pod should become Ready only after the endpoint returns HTTP 200.

## Roll back

Review the Helm release history and choose the last known-good revision:

    helm history node-app
    helm rollback node-app REVISION --wait
    kubectl rollout status deployment/node-app

Replace REVISION with the revision selected from helm history. Confirm the service and application health after rollback.

## Scaling and maintenance

- Horizontal autoscaling is disabled by default. Enable it with --set autoscaling.enabled=true only when the cluster has a working Metrics Server.
- The default PodDisruptionBudget keeps one pod available during voluntary disruptions. Keep at least two replicas for maintenance that relies on this protection.
- Review resource requests and limits against actual CPU and memory usage before changing production values.
- Run helm lint ./helm/node-app and helm template node-app ./helm/node-app before applying chart changes.

## Incident handling

For failed rollouts, inspect pod events with kubectl describe pod, check container logs, verify ECR image availability, and confirm the deployment role's EKS access. Do not paste AWS credentials, kubeconfig contents, or secret values into issues or logs.
