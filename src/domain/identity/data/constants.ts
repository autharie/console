import type { ApplicationKind, MetricDef, OverviewRange } from '../types'

export const ISSUER_HOST = 'auth.acme-sante.fr'

export const MCP_ENDPOINT = 'https://auth.acme-sante.fr/mcp/customers'

export const APPLICATION_KINDS: Record<ApplicationKind, string> = {
  spa: 'Single-page app',
  web: 'Web server',
  native: 'Native',
  m2m: 'Machine to machine',
  mcp: 'MCP agent',
}

export const APPLICATION_KIND_OPTIONS: ReadonlyArray<{
  value: ApplicationKind
  label: string
  hint: string
}> = [
  { value: 'spa', label: 'Single-page app', hint: 'React, Vue, Svelte' },
  { value: 'web', label: 'Web server', hint: 'Next.js, Rails, Axum' },
  { value: 'native', label: 'Native', hint: 'iOS, Android, desktop' },
  { value: 'm2m', label: 'Machine to machine', hint: 'Services and CI jobs' },
  { value: 'mcp', label: 'MCP agent', hint: 'An AI agent calling tools' },
]

export const WEBHOOK_EVENTS = [
  'user.created',
  'user.updated',
  'user.deleted',
  'login.succeeded',
  'login.failed',
  'password.reset',
]

export const AGENT_TOOLS = [
  'users.read',
  'users.update',
  'users.reset_password',
  'users.delete',
  'sessions.revoke',
  'invoices.read',
  'invoices.create',
]

export const SIM_AGENTS = ['support-bot', 'billing-agent', 'research-agent']

export const SIM_TOOLS = [
  'users.read',
  'users.reset_password',
  'users.delete',
  'invoices.read',
  'invoices.create',
]

export const POLICY_AGENTS: ReadonlyArray<readonly [string, string]> = [
  ['support-bot', 'support-bot'],
  ['billing-agent', 'billing-agent'],
  ['research-agent', 'research-agent'],
  ['*', 'Any agent'],
]

export const METRICS: ReadonlyArray<MetricDef> = [
  { key: 'sig', label: 'Sign-ins', unit: 'sign-ins', perDay: 4800, kind: 'sum', direction: 1 },
  {
    key: 'usr',
    label: 'Active users',
    unit: 'active users',
    perDay: 3200,
    kind: 'uniq',
    direction: 1,
  },
  {
    key: 'reg',
    label: 'New registrations',
    unit: 'registrations',
    perDay: 95,
    kind: 'sum',
    direction: 1,
  },
  {
    key: 'fail',
    label: 'Failed sign-ins',
    unit: 'failed sign-ins',
    perDay: 380,
    kind: 'sum',
    direction: -1,
  },
  {
    key: 'mfa',
    label: 'MFA challenges',
    unit: 'challenges',
    perDay: 1300,
    kind: 'sum',
    direction: 1,
  },
  { key: 'tok', label: 'Tokens issued', unit: 'tokens', perDay: 12600, kind: 'sum', direction: 1 },
]

export const OVERVIEW_RANGES: ReadonlyArray<{
  key: Exclude<OverviewRange, 'custom'>
  label: string
  days: number
}> = [
  { key: '24h', label: '24 h', days: 1 },
  { key: '7d', label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
  { key: '90d', label: '90 days', days: 90 },
]

export const FAILED_SIGNINS = [
  {
    time: '09:56',
    user: 'julien.morel@gmail.com',
    reason: 'Locked after 5 attempts',
    source: '81.250.3.44',
  },
  { time: '09:41', user: 'unknown@test.com', reason: 'Unknown user', source: '45.155.205.10' },
  {
    time: '09:12',
    user: 'sophie.lambert@free.fr',
    reason: 'Email not verified',
    source: '90.12.77.1',
  },
]

export const SIGN_IN_METHODS = [
  { label: 'Password', percent: 58 },
  { label: 'Passkey', percent: 24 },
  { label: 'Google', percent: 14 },
  { label: 'Magic link', percent: 4 },
]

export const LOCKED_SERIES = [3, 5, 4, 6, 2, 3, 4, 5, 9, 6, 4, 5, 3, 7]

export const IMPORT_SAMPLE = [
  { name: 'Julie Blanc', email: 'julie.blanc@gmail.com' },
  { name: 'Karim Haddad', email: 'k.haddad@free.fr' },
  { name: 'Lucie Martin', email: 'lucie.m@orange.fr' },
]

export const IMPORT_COLUMNS = [
  { column: 'email', example: 'julie.blanc@gmail.com', field: 'Email' },
  { column: 'given_name', example: 'Julie', field: 'First name' },
  { column: 'family_name', example: 'Blanc', field: 'Last name' },
  { column: 'phone', example: '+33 6 12 34 56 78', field: 'Ignore' },
]

export const IMPORT_FIELDS = ['Email', 'First name', 'Last name', 'Phone', 'Ignore']

export const BASE_USER_COUNT = 12210
export const SEED_USER_COUNT = 14
