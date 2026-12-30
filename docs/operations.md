# Operations Guide

## Deployment prerequisites

Before running the manual deployment workflow, verify all of the following:

- The ECR repository named in the deployment workflow exists in the configured AWS account and region.
- The EKS cluster named in the workflow exists and is reachable.
- The `AWS_ROLE_ARN` Actions secret points to an IAM role trusted for this repository.
- The role can authenticate to ECR, push images, describe the EKS cluster, and obtain the Kubernetes permissions required to update the release.
- The EKS access entry or RBAC mapping grants the deployment role access to the target namespace.
- The role trust policy is restricted to this repository and the intended branch. Prefer GitHub Actions OIDC over long-lived AWS access keys.

The account ID, region, ECR repository, and cluster name are configured in the deployment workflow. Review them before a deployment. The workflow checks the authenticated AWS account with STS and requires the configured EKS cluster to report `ACTIVE` before it builds or pushes an image. A mismatch or unavailable cluster stops the workflow before deployment.

## Run a deployment

1. Open Actions in the GitHub repository.
2. Select the Node.js EKS CI/CD workflow.
3. Choose Run workflow on the intended branch.
4. Review the target AWS account, region, ECR repository, and EKS cluster.
5. Enable the confirmation input only after the target has been verified.
6. Start the workflow and review the account/cluster preflight, image build and push, Helm upgrade, and rollout steps.

Deployments are serialized for the target EKS environment; a second manual run waits rather than cancelling an active deployment. The workflow tags the image with the Git commit SHA and passes that revision into the image as `GIT_COMMIT`. The `/version` endpoint and OCI image revision label expose the same immutable identifier for release traceability.

## Verify the release

    kubectl get deployment node-app
    kubectl get pods -l app=node-app
    kubectl get service node-app
    kubectl rollout status deployment/node-app --timeout=5m
    kubectl logs deployment/node-app --tail=100

The application exposes `GET /health` for liveness, `GET /ready` for readiness, and `GET /version` for the package version and embedded source revision. The Docker image health check and Kubernetes startup/liveness probes use `/health`; the Kubernetes readiness probe uses `/ready`. The readiness route currently confirms that the process can accept traffic. Add dependency checks to it when the application gains dependencies that must be available before traffic is routed. A startup probe gives the application up to 60 seconds to become responsive before liveness checks begin.

The Helm chart also configures a zone-based topology spread constraint with `ScheduleAnyway`. This encourages replicas to be distributed across availability zones when the cluster has suitable nodes without making a missing zone a hard scheduling blocker.

## Roll back

The workflow uses Helm's `--wait --atomic --timeout 5m` options. Helm waits for the release to become ready and automatically rolls back a failed upgrade within the timeout. For a later application-level issue, review the release history and choose the last known-good revision:

    helm history node-app
    helm rollback node-app REVISION --wait
    kubectl rollout status deployment/node-app

Replace REVISION with the revision selected from `helm history`. Confirm the service and application health after rollback.

## Scaling and maintenance

- Horizontal autoscaling is disabled by default. Enable it with `--set autoscaling.enabled=true` only when the cluster has a working Metrics Server.
- The default PodDisruptionBudget keeps one pod available during voluntary disruptions. Keep at least two replicas for maintenance that relies on this protection.
- Review resource requests and limits against actual CPU and memory usage before changing production values.
- Run `helm lint ./helm/node-app` and `helm template node-app ./helm/node-app` before applying chart changes.

## Incident handling

For failed rollouts, inspect pod events with `kubectl describe pod`, check container logs, verify ECR image availability, and confirm the deployment role's EKS access. Check the `/version` endpoint before rollback to identify the exact source revision currently running. Do not paste AWS credentials, kubeconfig contents, or secret values into issues or logs.
