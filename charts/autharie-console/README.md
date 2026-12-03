# autharie-console

Deploys the console: a Deployment, its Service, a PodDisruptionBudget when
there is more than one replica, and optionally an HTTPRoute.

```bash
helm upgrade --install console charts/autharie-console \
  --set image.tag=sha-<commit> \
  --set config.apiUrl=https://app.example.com/api \
  --set config.oidc.issuerUrl=https://iam.example.com/realms/autharie \
  --set config.oidc.clientId=console
```

## What the image must do

The chart configures the console at runtime, not at build time. It passes
`API_URL`, `OIDC_ISSUER_URL`, `OIDC_CLIENT_ID`, `SUPPORT_URL` and `DOCS_URL`
to the container, and the image renders them into `/config.json` when it
starts:

```json
{
  "api_url": "${API_URL}",
  "oidc_issuer_url": "${OIDC_ISSUER_URL}",
  "oidc_client_id": "${OIDC_CLIENT_ID}",
  "support_url": "${SUPPORT_URL}",
  "docs_url": "${DOCS_URL}"
}
```

The image built from this repository (`ghcr.io/autharie/autharie-console`)
does this, and so does the console image from the former monorepo
(`ghcr.io/ferrislabs/autharie-console`). The defaults fit the first: nginx
unprivileged on 8080, read-only root filesystem, `/tmp` as an emptyDir. The
second listens on 80 and runs as root, so it needs the hardening removed. Helm
merges maps, hence the nulls:

```yaml
image:
  repository: ghcr.io/ferrislabs/autharie-console
containerPort: 80
podSecurityContext:
  runAsNonRoot: null
  runAsUser: null
  runAsGroup: null
securityContext:
  readOnlyRootFilesystem: null
  capabilities: null
```

## Values

| Key                                   | Default                             |                                                   |
| ------------------------------------- | ----------------------------------- | ------------------------------------------------- |
| `image.repository`                    | `ghcr.io/autharie/autharie-console` |                                                   |
| `image.tag`                           | the chart's `appVersion`            | pin to `sha-<commit>`                             |
| `replicaCount`                        | `1`                                 | the PodDisruptionBudget exists from 2             |
| `config.apiUrl`                       | required                            | the control plane API, as the browser reaches it  |
| `config.oidc.issuerUrl`               | required                            |                                                   |
| `config.oidc.clientId`                | required                            | the realm's public client                         |
| `config.supportUrl`, `config.docsUrl` | empty                               | links in the user menu, hidden when empty         |
| `containerPort`                       | `8080`                              | where nginx listens inside the image              |
| `httpRoute.enabled`                   | `false`                             | off when another route already serves the Service |
