import type { ApplicationType } from './application-type'

export type SnippetInput = {
  kind: ApplicationType
  issuer: string
  clientId: string
  redirectUri?: string
}

export type Snippet = { caption: string; code: string }

const WEB_REDIRECT = 'https://your-app.example.com/callback'
const NATIVE_REDIRECT = 'com.example.app://oauth'
const SECRET_PLACEHOLDER = '<paste the secret>'

const trimSlash = (value: string): string => value.replace(/\/+$/, '')

export const discoveryUrl = (issuer: string): string =>
  `${trimSlash(issuer)}/.well-known/openid-configuration`

export function applicationSnippet({ kind, issuer, clientId, redirectUri }: SnippetInput): Snippet {
  const base = trimSlash(issuer)
  switch (kind) {
    case 'spa':
      return {
        caption: 'TypeScript · oidc-client-ts',
        code: [
          "import { UserManager } from 'oidc-client-ts'",
          '',
          'const userManager = new UserManager({',
          `  authority: '${base}',`,
          `  client_id: '${clientId}',`,
          `  redirect_uri: '${redirectUri ?? WEB_REDIRECT}',`,
          "  response_type: 'code',",
          "  scope: 'openid profile email',",
          '})',
        ].join('\n'),
      }
    case 'web':
      return {
        caption: '.env',
        code: [
          `OIDC_ISSUER=${base}`,
          `OIDC_CLIENT_ID=${clientId}`,
          `OIDC_CLIENT_SECRET=${SECRET_PLACEHOLDER}`,
          `OIDC_REDIRECT_URI=${redirectUri ?? WEB_REDIRECT}`,
        ].join('\n'),
      }
    case 'native':
      return {
        caption: 'JSON config',
        code: JSON.stringify(
          {
            issuer: base,
            clientId,
            redirectUri: redirectUri ?? NATIVE_REDIRECT,
            scopes: ['openid', 'profile', 'email'],
          },
          null,
          2
        ),
      }
    case 'm2m':
      return {
        caption: 'curl',
        code: [
          `curl -X POST ${base}/protocol/openid-connect/token \\`,
          '  -d grant_type=client_credentials \\',
          `  -d client_id=${clientId} \\`,
          `  -d 'client_secret=${SECRET_PLACEHOLDER}'`,
        ].join('\n'),
      }
    case 'device':
      return {
        caption: 'curl',
        code: [
          `curl -X POST ${base}/protocol/openid-connect/auth/device \\`,
          `  -d client_id=${clientId} \\`,
          "  -d 'scope=openid profile'",
          '',
          `curl -X POST ${base}/protocol/openid-connect/token \\`,
          '  -d grant_type=urn:ietf:params:oauth:grant-type:device_code \\',
          `  -d client_id=${clientId} \\`,
          "  -d 'device_code=<device_code from the first response>'",
        ].join('\n'),
      }
  }
}
