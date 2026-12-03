import type { Span, Trace, TraceFilter, TraceSort, ServiceKey } from '../types'
import { IPS } from '../data/observability'

export const DURATION_BUCKETS = [
  { lo: 0, hi: 10, label: '< 10 ms' },
  { lo: 10, hi: 50, label: '10–50' },
  { lo: 50, hi: 100, label: '50–100' },
  { lo: 100, hi: 250, label: '100–250' },
  { lo: 250, hi: 500, label: '250–500' },
  { lo: 500, hi: 1000, label: '0.5–1 s' },
  { lo: 1000, hi: 1e9, label: '> 1 s' },
]

export const SERVICE_BG: Record<ServiceKey, string> = {
  gateway: 'bg-subtle',
  api: 'bg-brand',
  db: 'bg-ok',
  crypto: 'bg-wa',
  smtp: 'bg-er',
  policy: 'bg-info',
  cache: 'bg-subtle',
}

export const percentile = (values: number[], p: number): number => {
  if (!values.length) return 0
  const s = [...values].sort((x, y) => x - y)
  return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0
}

type Step = readonly [string, ServiceKey, number, Record<string, string>]

const STEPS: Record<string, ReadonlyArray<Step>> = {
  token: [
    [
      'db SELECT client',
      'db',
      0.08,
      { 'db.statement': 'SELECT * FROM clients WHERE client_id = $1' },
    ],
    [
      'db SELECT session',
      'db',
      0.12,
      { 'db.statement': 'SELECT * FROM user_sessions WHERE id = $1' },
    ],
    ['sign jwt', 'crypto', 0.3, { 'jwt.alg': 'RS256', 'jwt.kid': 'k-2026-11' }],
    ['db INSERT event', 'db', 0.1, { 'db.statement': 'INSERT INTO events (…)' }],
  ],
  account: [
    ['db SELECT user', 'db', 0.1, { 'db.statement': 'SELECT * FROM users WHERE id = $1' }],
    [
      'db SELECT credentials',
      'db',
      0.18,
      { 'db.statement': 'SELECT * FROM credentials WHERE user_id = $1' },
    ],
    ['render account', 'api', 0.35, {}],
  ],
  auth: [
    ['db SELECT user', 'db', 0.05, { 'db.statement': 'SELECT * FROM users WHERE email = $1' }],
    ['argon2 verify', 'crypto', 0.45, { 'argon2.m_cost': '19456', 'argon2.t_cost': '2' }],
    ['db INSERT event', 'db', 0.05, { 'db.statement': 'INSERT INTO events (…)' }],
  ],
  userinfo: [
    ['verify jwt', 'crypto', 0.25, { 'jwt.alg': 'RS256' }],
    ['db SELECT user', 'db', 0.3, { 'db.statement': 'SELECT * FROM users WHERE id = $1' }],
  ],
  admin: [
    ['policy check', 'policy', 0.08, { policy: 'admin.users.create', decision: 'allow' }],
    ['db INSERT user', 'db', 0.25, { 'db.statement': 'INSERT INTO users (…)' }],
    ['db INSERT event', 'db', 0.06, { 'db.statement': 'INSERT INTO events (…)' }],
    ['webhook enqueue', 'api', 0.08, { webhook: 'user.created' }],
  ],
  mcp: [
    [
      'policy eval (Cedar)',
      'policy',
      0.12,
      { agent: 'support-bot', decision: 'allow', policy: '#1' },
    ],
    ['tool users.read', 'api', 0.45, { tool: 'users.read' }],
    ['db SELECT users', 'db', 0.25, { 'db.statement': 'SELECT id, email FROM users LIMIT 20' }],
  ],
}

export function spansOf(tr: Trace): Span[] {
  const d = tr.duration
  const spans: Span[] = []
  const [method = '', route = ''] = tr.op.split(' ')
  const add = (
    name: string,
    service: ServiceKey,
    depth: number,
    start: number,
    duration: number,
    attrs: Record<string, string>,
    error = false
  ) =>
    spans.push({
      name,
      service,
      depth,
      start: Math.max(0, start),
      duration: Math.max(0.3, duration),
      attrs,
      error,
    })
  add(
    'gateway ' + method,
    'gateway',
    0,
    0,
    d,
    {
      'http.method': method,
      'http.route': route,
      'http.status_code': tr.code,
      'client.address': IPS[tr.id.charCodeAt(0) % IPS.length] ?? '',
    },
    tr.status === 'er'
  )
  if (tr.kind === 'wk') {
    add('cache lookup', 'cache', 1, d * 0.2, d * 0.5, { 'cache.hit': 'true' })
    return spans
  }
  const a0 = Math.min(2, d * 0.05)
  const ad = d - a0 * 2
  add(
    'ferriskey-api ' + tr.kind,
    'api',
    1,
    a0,
    ad,
    { realm: tr.realm, client_id: tr.client, 'service.version': '0.9.1' },
    tr.status === 'er'
  )
  if (tr.smtp) {
    add('db SELECT user', 'db', 2, a0 + 6, 22, {
      'db.statement': 'SELECT * FROM users WHERE email = $1',
    })
    add('argon2 verify', 'crypto', 2, a0 + 32, 310, {
      'argon2.m_cost': '19456',
      'argon2.t_cost': '2',
    })
    add(
      'smtp send (verification)',
      'smtp',
      2,
      a0 + 352,
      ad - 366,
      {
        'smtp.host': 'smtp.autharie.cloud',
        'smtp.code': '421',
        error: 'timeout after ' + Math.round(ad - 366) + ' ms',
      },
      true
    )
    add('db INSERT event', 'db', 2, ad - 12, 10, { 'db.statement': 'INSERT INTO events (…)' })
    return spans
  }
  let cursor = a0 + ad * 0.04
  ;(STEPS[tr.kind] ?? []).forEach(([name, service, share, attrs]) => {
    const w = ad * share
    add(name, service, 2, cursor, w, attrs)
    cursor += w + ad * 0.03
  })
  return spans
}

export type TraceQuery = {
  q: string
  status: TraceFilter
  bucket: number | null
  sort: TraceSort
}

export function baseTraces(traces: Trace[], q: string, status: TraceFilter): Trace[] {
  const needle = q.toLowerCase().trim()
  return traces.filter(
    (t) =>
      (!needle ||
        `${t.op} ${t.id} ${t.realm} ${t.client} ${t.code}`.toLowerCase().includes(needle)) &&
      (status === 'all' || (status === 'err' ? t.status !== 'ok' : t.duration >= 500))
  )
}

export function listTraces(traces: Trace[], query: TraceQuery): Trace[] {
  const base = baseTraces(traces, query.q, query.status)
  const bucket = query.bucket === null ? undefined : DURATION_BUCKETS[query.bucket]
  const list = bucket ? base.filter((t) => t.duration >= bucket.lo && t.duration < bucket.hi) : base
  return list
    .slice()
    .sort(query.sort === 'time' ? (a, b) => b.t - a.t : (a, b) => b.duration - a.duration)
}

export const selectedTrace = (list: Trace[], id: string | undefined): Trace | null =>
  list.find((t) => t.id === id) ?? list[0] ?? null
