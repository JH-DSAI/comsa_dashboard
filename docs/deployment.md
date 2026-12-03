# Deployment (JHU IDIES k8s-dev)

How the hosted instance at https://dev.sites.idies.jhu.edu/comsa-dashboard is built and deployed. To run the platform on your own machine, use the Docker quick start in the [README](../README.md) instead.

## Automatic deployment

Every push to `master` runs `.github/workflows/deploy.yml`:

1. Builds the backend and/or frontend image (only the parts whose files changed; a change to `deploy.yml` rebuilds both).
2. Pushes them to `ghcr.io/jh-dsai/comsa_dashboard-{backend,frontend}`.
3. Applies `k8s/*.yaml` on the cluster over SSH and restarts both deployments.

To redeploy without a code change, run the **Deploy to k8s-dev** workflow manually from the Actions tab (`force_backend_rebuild` rebuilds the backend with no layer cache).

## Working on the cluster

```bash
ssh <you>@dslogin01.pha.jhu.edu
ssh -p 14132 k8slgn.idies.jhu.edu
export KUBECONFIG=/var/k8s/users/<you>/k8s-dev-comsa-dashboard-admins.conf

kubectl get pods -n comsa-dashboard
kubectl logs -f deployment/comsa-backend -n comsa-dashboard
kubectl rollout restart deployment/comsa-backend -n comsa-dashboard
curl https://dev.sites.idies.jhu.edu/comsa-dashboard/api/health
```

`scripts/troubleshoot-pods.sh` collects pod status and logs; `scripts/setup-ghcr-secret.sh` (re)creates the `ghcr-secret` image-pull secret.

## Architecture

- **Ingress** (`k8s/ingress.yaml`): `/comsa-dashboard/api/*` goes to the backend with the prefix stripped; everything else under `/comsa-dashboard/` goes to the frontend. `docker/nginx.conf` reproduces this for local Docker runs.
- **Frontend**: React build served by nginx on port 8080. The API base URL `/comsa-dashboard/api` is baked in at build time from `frontend/.env.production`.
- **Backend**: R plumber API on port 8000.
- **Database**: external PostgreSQL; connection settings come from the `comsa-db-credentials` secret (`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`).
