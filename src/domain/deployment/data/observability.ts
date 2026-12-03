import { NOW } from '@/lib/seeded'

import type { FieldValue, LogLevel, LogLine, Trace, TraceKind } from '../types'

type LogTemplate = readonly [LogLevel, string, string, Record<string, FieldValue>]

const REALMS = ['customers', 'customers', 'customers', 'customers', 'staff']
const CLIENTS = [
  'patient-portal-spa',
  'patient-portal-spa',
  'practitioner-mobile',
  'backoffice',
  'partners-api',
]
export const IPS = [
  '81.250.3.44',
  '90.12.77.201',
  '176.144.8.19',
  '2a01:cb00:12::4',
  '92.184.105.3',
]
const EMAILS = [
  'camille.durand',
  'julien.morel',
  'lea.martin',
  'hugo.petit',
  'ines.bernard',
  'lucas.robert',
]

const OPS: ReadonlyArray<readonly [string, number, TraceKind, number]> = [
  ['POST /protocol/openid-connect/token', 38, 'token', 6],
  ['GET /realms/customers/account', 170, 'account', 3],
  ['POST /login-actions/authenticate', 260, 'auth', 3],
  ['GET /.well-known/openid-configuration', 3, 'wk', 3],
  ['GET /protocol/openid-connect/userinfo', 22, 'userinfo', 2],
  ['POST /admin/realms/customers/users', 120, 'admin', 1],
  ['POST /mcp/tools/call', 64, 'mcp', 2],
]

const SAMPLE_LINES: ReadonlyArray<readonly [string, LogLevel, string, string]> = [
  [
    '09:56:12.402',
    'info',
    'token issued client=patient-portal-spa grant=authorization_code',
    'ferriskey-api',
  ],
  ['09:56:11.988', 'info', 'login success realm=customers method=passkey', 'ferriskey-api'],
  [
    '09:56:10.115',
    'warn',
    'login failed realm=customers reason=invalid_password attempts=3',
    'ferriskey-api',
  ],
  [
    '09:56:09.730',
    'info',
    'GET /realms/customers/.well-known/openid-configuration 200 3ms',
    'gateway',
  ],
  [
    '09:56:07.204',
    'error',
    'smtp send failed host=smtp.autharie.cloud code=421 retry_in=30s',
    'mailer',
  ],
  ['09:56:06.881', 'info', 'token refreshed client=practitioner-mobile', 'ferriskey-api'],
  ['09:56:05.312', 'info', 'agent call allowed agent=support-bot tool=users.read policy=#1', 'mcp'],
  ['09:56:04.006', 'warn', 'rate limit near ip=81.250.3.44 bucket=login 48/60', 'gateway'],
  [
    '09:56:02.553',
    'info',
    'POST /realms/customers/protocol/openid-connect/token 200 41ms',
    'gateway',
  ],
]

export type LogEngine = {
  traces: Trace[]
  lines: LogLine[]
  end: () => number
  lastId: () => number
  tick: () => void
}

export function createLogEngine(): LogEngine {
  let s = 4242
  const OR = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  const pk = <T>(a: readonly T[]): T => a[Math.floor(OR() * a.length)] as T
  const hex = (n: number) =>
    Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(OR() * 16)]).join('')
  const T0 = NOW.getTime()
  let end = T0 + 13000
  let lid = 0

  const weighted = OPS.flatMap((x) => Array<(typeof OPS)[number]>(x[3]).fill(x))
  const traces: Trace[] = []
  for (let i = 0; i < 44; i++) {
    const o = pk(weighted)
    const r = OR()
    const duration = Math.max(2, Math.round(o[1] * (0.55 + r * r * 2.4)))
    let status: Trace['status'] = 'ok'
    let code = o[2] === 'admin' ? '201' : '200'
    if (OR() < 0.06) {
      status = 'wa'
      code = '429'
    }
    const id = hex(16)
    const t = T0 - Math.round(OR() * 3500e3)
    const realm = pk(REALMS)
    const client = pk(CLIENTS)
    traces.push({ id, op: o[0], kind: o[2], duration, status, code, t, realm, client, smtp: false })
  }
  traces.push({
    id: '9c1e4b7f20a35d68',
    op: 'POST /login-actions/authenticate',
    kind: 'auth',
    duration: 1204,
    status: 'er',
    code: '504',
    t: T0 - 262e3,
    realm: 'customers',
    client: 'patient-portal-spa',
    smtp: true,
  })
  traces.push({
    id: '3b8d0e6a91c4f275',
    op: 'POST /login-actions/authenticate',
    kind: 'auth',
    duration: 1188,
    status: 'er',
    code: '504',
    t: T0 - 1934e3,
    realm: 'customers',
    client: 'practitioner-mobile',
    smtp: true,
  })
  traces.sort((a, b) => b.t - a.t)

  const templates: ReadonlyArray<readonly [number, () => LogTemplate]> = [
    [
      9,
      () => [
        'info',
        'ferriskey-api',
        'token issued',
        {
          client: pk(CLIENTS),
          grant: pk(['authorization_code', 'refresh_token', 'client_credentials']),
          realm: pk(REALMS),
        },
      ],
    ],
    [
      7,
      () => [
        'info',
        'ferriskey-api',
        'login success',
        {
          realm: pk(REALMS),
          method: pk(['password', 'passkey', 'passkey', 'totp']),
          user: pk(EMAILS),
        },
      ],
    ],
    [
      3,
      () => {
        const realm = pk(REALMS)
        const reason = pk(['invalid_password', 'invalid_password', 'unknown_user', 'totp_mismatch'])
        const attempts = 1 + Math.floor(OR() * 4)
        const ip = pk(IPS)
        return ['warn', 'ferriskey-api', 'login failed', { realm, reason, attempts, ip }]
      },
    ],
    [
      8,
      () => {
        const p = pk([
          'GET /realms/customers/.well-known/openid-configuration',
          'GET /realms/customers/protocol/openid-connect/certs',
          'POST /realms/customers/protocol/openid-connect/token',
          'GET /realms/customers/account',
        ])
        const ms = p.startsWith('POST') ? 30 + Math.round(OR() * 40) : 1 + Math.round(OR() * 8)
        return ['info', 'gateway', p, { status: 200, duration: ms + 'ms' }]
      },
    ],
    [
      5,
      () => [
        'info',
        'ferriskey-api',
        'token refreshed',
        { client: pk(CLIENTS), realm: pk(REALMS) },
      ],
    ],
    [
      2,
      () => [
        'info',
        'mcp',
        'agent call allowed',
        {
          agent: 'support-bot',
          tool: pk(['users.read', 'sessions.list', 'users.read']),
          policy: '#1',
        },
      ],
    ],
    [
      0.6,
      () => [
        'warn',
        'mcp',
        'agent call denied',
        { agent: 'support-bot', tool: 'users.delete', policy: '#3' },
      ],
    ],
    [
      1,
      () => {
        const ip = pk(IPS)
        const used = 44 + Math.floor(OR() * 14) + '/60'
        return ['warn', 'gateway', 'rate limit near', { ip, bucket: 'login', used }]
      },
    ],
    [
      0.7,
      () => [
        'error',
        'mailer',
        'smtp send failed',
        { host: 'smtp.autharie.cloud', code: 421, retry_in: '30s' },
      ],
    ],
    [
      1,
      () => [
        'info',
        'mailer',
        'email sent',
        { template: pk(['verify_email', 'reset_password', 'magic_link']), realm: pk(REALMS) },
      ],
    ],
    [
      0.8,
      () => {
        const ms = 80 + Math.round(OR() * 120) + 'ms'
        return [
          'info',
          'operator',
          'reconcile ok',
          { resource: 'ferriskey/acme-prod', duration: ms },
        ]
      },
    ],
  ]
  const weightSum = templates.reduce((a, x) => a + x[0], 0)
  const pickTemplate = (): LogTemplate => {
    let r = OR() * weightSum
    for (const x of templates) {
      r -= x[0]
      if (r < 0) return x[1]()
    }
    return (templates[0] as (typeof templates)[number])[1]()
  }

  const lines: LogLine[] = []
  const mk = (t: number, a: LogTemplate): LogLine => ({
    id: ++lid,
    t,
    level: a[0],
    source: a[1],
    message: a[2],
    fields: a[3],
  })

  const batches: ReadonlyArray<readonly [number, number]> = [
    [600, 864e5],
    [220, 36e5],
    [90, 9e5],
  ]
  batches.forEach(([n, span]) => {
    for (let i = 0; i < n; i++) {
      const t = T0 - Math.round(OR() * span)
      lines.push(mk(t, pickTemplate()))
    }
  })

  traces.forEach((tr) => {
    const level: LogLevel = tr.status === 'er' ? 'error' : tr.status === 'wa' ? 'warn' : 'info'
    lines.push(
      mk(tr.t, [
        level,
        'gateway',
        tr.op,
        { status: Number(tr.code), duration: tr.duration + 'ms', trace: tr.id },
      ])
    )
    if (tr.kind !== 'wk') {
      const message =
        tr.status === 'er'
          ? 'request failed'
          : tr.kind === 'token'
            ? 'token issued'
            : tr.kind === 'auth'
              ? 'login attempt'
              : 'request handled'
      lines.push(
        mk(tr.t + Math.min(2, tr.duration), [
          tr.status === 'er' ? 'error' : 'info',
          'ferriskey-api',
          message,
          { realm: tr.realm, client: tr.client, trace: tr.id },
        ])
      )
    }
    if (tr.smtp) {
      lines.push(
        mk(tr.t + 400, [
          'error',
          'mailer',
          'smtp send failed',
          { host: 'smtp.autharie.cloud', code: 421, retry_in: '30s', trace: tr.id },
        ])
      )
    }
  })

  SAMPLE_LINES.forEach(([time, level, text, source]) => {
    const [h, m, sec] = time.split(':')
    const d = new Date(NOW)
    d.setHours(Number(h), Number(m), 0, 0)
    const fields: Record<string, FieldValue> = {}
    const words: string[] = []
    text.split(' ').forEach((p) => {
      const i = p.indexOf('=')
      if (i > 0) fields[p.slice(0, i)] = p.slice(i + 1)
      else words.push(p)
    })
    lines.push(
      mk(d.getTime() + Math.round(parseFloat(sec ?? '0') * 1000), [
        level,
        source,
        words.join(' '),
        fields,
      ])
    )
  })
  lines.sort((a, b) => b.t - a.t)

  const tick = () => {
    const k = OR() < 0.55 ? 1 : 2
    for (let i = 0; i < k; i++) {
      end += 700 + Math.round(OR() * 1500)
      lines.unshift(mk(end, pickTemplate()))
    }
  }

  return { traces, lines, end: () => end, lastId: () => lid, tick }
}
