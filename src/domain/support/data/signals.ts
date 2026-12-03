import type { ChangeLine, LogLine, TraceLine } from '../types'

export const LOGS: LogLine[] = [
  {
    t: '09:56:12.402',
    level: 'info',
    msg: 'token issued client=patient-portal-spa grant=authorization_code',
    src: 'ferriskey-api',
  },
  {
    t: '09:56:11.988',
    level: 'info',
    msg: 'login success realm=customers method=passkey',
    src: 'ferriskey-api',
  },
  {
    t: '09:56:10.115',
    level: 'warn',
    msg: 'login failed realm=customers reason=invalid_password attempts=3',
    src: 'ferriskey-api',
  },
  {
    t: '09:56:09.730',
    level: 'info',
    msg: 'GET /realms/customers/.well-known/openid-configuration 200 3ms',
    src: 'gateway',
  },
  {
    t: '09:56:07.204',
    level: 'error',
    msg: 'smtp send failed host=smtp.autharie.cloud code=421 retry_in=30s',
    src: 'mailer',
  },
  {
    t: '09:56:06.881',
    level: 'info',
    msg: 'token refreshed client=practitioner-mobile',
    src: 'ferriskey-api',
  },
  {
    t: '09:56:05.312',
    level: 'info',
    msg: 'agent call allowed agent=support-bot tool=users.read policy=#1',
    src: 'mcp',
  },
  {
    t: '09:56:04.006',
    level: 'warn',
    msg: 'rate limit near ip=81.250.3.44 bucket=login 48/60',
    src: 'gateway',
  },
  {
    t: '09:56:02.553',
    level: 'info',
    msg: 'POST /realms/customers/protocol/openid-connect/token 200 41ms',
    src: 'gateway',
  },
]

export const TRACES: TraceLine[] = [
  { op: 'POST /protocol/openid-connect/token', ms: 41, status: '200' },
  { op: 'GET /realms/customers/account', ms: 182, status: '200' },
  { op: 'POST /login-actions/authenticate', ms: 1204, status: '504' },
  { op: 'GET /.well-known/openid-configuration', ms: 3, status: '200' },
]

export const AUDIT: ChangeLine[] = [
  { at: 'Dec 2 09:41', actor: 'Nathael Bonnal', action: 'deployment.create', target: 'acme-eu' },
  {
    at: 'Dec 2 09:30',
    actor: 'Autharie',
    action: 'deployment.upgrade',
    target: 'acme-staging · 0.9.1 → 0.9.2',
  },
  {
    at: 'Dec 1 18:02',
    actor: 'Léa Martin',
    action: 'network.allowlist.update',
    target: 'acme-prod · 2 ranges',
  },
  { at: 'Dec 1 17:40', actor: 'Léa Martin', action: 'invitation.accept', target: 'role Developer' },
  {
    at: 'Dec 1 11:15',
    actor: 'API token ci-deploy',
    action: 'application.update',
    target: 'patient-portal-spa',
  },
  { at: 'Nov 30 22:04', actor: 'support-bot', action: 'agent.call.denied', target: 'users.delete' },
  {
    at: 'Nov 29 16:20',
    actor: 'Hugo Petit',
    action: 'billing.payment_method.update',
    target: 'Visa •••• 4242',
  },
  {
    at: 'Nov 24 03:06',
    actor: 'Autharie',
    action: 'deployment.upgrade',
    target: 'acme-prod · 0.9.0 → 0.9.1',
  },
]
