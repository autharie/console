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

The console image built from the former monorepo
(`ghcr.io/ferrislabs/autharie-console`) does this. A console that reads
`import.meta.env.VITE_*` instead has its configuration baked in at build time,
and these values do nothing to it.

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
| `containerPort`                       | `80`                                | where nginx listens inside the image              |
| `httpRoute.enabled`                   | `false`                             | off when another route already serves the Service |
