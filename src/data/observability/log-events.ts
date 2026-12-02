import type { Schemas } from '@/api/api.client'
import type { LogLine } from '@/domain/logs/stream'
import {
  DAY,
  HOUR,
  MINUTE,
  between,
  pick,
  seeded,
  weighted,
  whole,
  hex,
  type Random,
} from './seeded'

/** What the search index calls a line's level. */
export type StoredLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal' | 'unknown'

const API = 'ferriskey-api'
const WEB = 'ferriskey-web'
const DB = 'postgres'

export interface LogEvent {
  at: number
  source: string
  level: StoredLevel
  /** The template the line came from: what "the same line again" means. */
  signature: string
  /** As the container wrote it, colour codes and own timestamp included: the live tail's input. */
  raw: string
  /** What the search index keeps as the message. */
  message: string
}

type Written = Pick<LogEvent, 'level' | 'raw' | 'message'>

interface Template {
  id: string
  source: string
  /** Zero keeps it out of the background noise; only the scripted incidents use it. */
  weight: number
  write: (at: number, random: Random) => Written
}

const ESC = '\u001b'
const PAINT = { trace: '35', debug: '34', info: '32', warn: '33', error: '31' } as const
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const two = (value: number) => String(value).padStart(2, '0')

/** The shape every `tracing` subscriber writes to a terminal. */
function tracing(
  at: number,
  level: 'trace' | 'debug' | 'info' | 'warn' | 'error',
  target: string,
  body: string
): Written {
  const label = level.toUpperCase().padStart(5)

  return {
    level,
    raw:
      `${ESC}[2m${new Date(at).toISOString()}${ESC}[0m ${ESC}[${PAINT[level]}m${label}${ESC}[0m ` +
      `${ESC}[2m${target}${ESC}[0m${ESC}[2m:${ESC}[0m ${body}`,
    message: `${target}: ${body}`,
  }
}

function nginxAccess(
  at: number,
  ip: string,
  request: string,
  status: number,
  bytes: number
): Written {
  const moment = new Date(at)
  const stamp =
    `${two(moment.getUTCDate())}/${MONTHS[moment.getUTCMonth()]}/${moment.getUTCFullYear()}:` +
    `${two(moment.getUTCHours())}:${two(moment.getUTCMinutes())}:${two(moment.getUTCSeconds())} +0000`
  const line = `${ip} - - [${stamp}] "${request} HTTP/1.1" ${status} ${bytes} "-" "Mozilla/5.0 (X11; Linux x86_64) Firefox/131.0"`

  return { level: 'unknown', raw: line, message: line }
}

function nginxLog(
  at: number,
  level: 'info' | 'warn' | 'error',
  pid: number,
  body: string
): Written {
  const moment = new Date(at)
  const stamp =
    `${moment.getUTCFullYear()}/${two(moment.getUTCMonth() + 1)}/${two(moment.getUTCDate())} ` +
    `${two(moment.getUTCHours())}:${two(moment.getUTCMinutes())}:${two(moment.getUTCSeconds())}`

  return {
    level,
    raw: `${stamp} [${level}] ${pid}#${pid}: ${body}`,
    message: `${pid}#${pid}: ${body}`,
  }
}

const PG_LEVELS = { LOG: 'info', WARNING: 'warn', ERROR: 'error', FATAL: 'fatal' } as const

function postgres(at: number, label: keyof typeof PG_LEVELS, pid: number, body: string): Written {
  const moment = new Date(at)
  const stamp =
    `${moment.getUTCFullYear()}-${two(moment.getUTCMonth() + 1)}-${two(moment.getUTCDate())} ` +
    `${two(moment.getUTCHours())}:${two(moment.getUTCMinutes())}:${two(moment.getUTCSeconds())}.` +
    `${String(moment.getUTCMilliseconds()).padStart(3, '0')} UTC`

  return {
    level: PG_LEVELS[label],
    raw: `${stamp} [${pid}] ${label}:  ${body}`,
    message: `[${pid}] ${label}:  ${body}`,
  }
}

const IPS = [
  '203.0.113.44',
  '198.51.100.17',
  '192.0.2.88',
  '203.0.113.9',
  '198.51.100.203',
  '10.42.1.17',
]
const CLIENTS = ['console', 'mobile-app', 'billing-service', 'grafana', 'backoffice', 'ci-runner']
const USERS = ['amelie', 'karim', 'lea', 'noah', 'baptiste', 'svc-sync']
const EMAILS = ['amelie@ferrislabs.example', 'noah@partner.example', 'lea@ferrislabs.example']
const ORIGINS = [
  'https://staging.ferrislabs.example',
  'http://localhost:5173',
  'https://old-portal.example',
]

const ROUTES: readonly (readonly [string, string, number, number])[] = [
  ['POST', '/realms/master/protocol/openid-connect/token', 8, 40],
  ['GET', '/realms/master/protocol/openid-connect/userinfo', 2, 9],
  ['GET', '/realms/master/protocol/openid-connect/certs', 1, 3],
  ['GET', '/realms/master/.well-known/openid-configuration', 1, 3],
  ['GET', '/admin/realms/master/users', 18, 60],
  ['POST', '/realms/master/login-actions/authenticate', 90, 170],
  ['GET', '/admin/realms/master/clients', 10, 30],
]

const ASSETS = [
  '/',
  '/assets/index-3f9a1c.js',
  '/assets/index-8bd21e.css',
  '/realms/master/login',
  '/favicon.svg',
  '/assets/vendor-71c0aa.js',
]

const TEMPLATES: Template[] = [
  {
    id: 'api.token.issued',
    source: API,
    weight: 14,
    write: (at, random) =>
      tracing(
        at,
        'info',
        'ferriskey::auth::token',
        `token issued client_id=${pick(random, CLIENTS)} realm=master grant_type=${weighted(
          random,
          [
            ['authorization_code', 5],
            ['client_credentials', 3],
            ['refresh_token', 6],
          ]
        )} latency_ms=${whole(random, 6, 38)}`
      ),
  },
  {
    id: 'api.login.ok',
    source: API,
    weight: 6,
    write: (at, random) =>
      tracing(
        at,
        'info',
        'ferriskey::auth::login',
        `user authenticated user=${pick(random, USERS)} realm=master method=password mfa=${weighted(
          random,
          [
            ['totp', 3],
            ['none', 2],
          ]
        )}`
      ),
  },
  {
    id: 'api.login.failed',
    source: API,
    weight: 1.2,
    write: (at, random) =>
      tracing(
        at,
        'warn',
        'ferriskey::auth::login',
        `login failed user=${pick(random, USERS)} reason=invalid_credentials ip=${pick(random, IPS)} attempts=${whole(random, 1, 4)}`
      ),
  },
  {
    id: 'api.grant.invalid',
    source: API,
    weight: 0.7,
    write: (at, random) =>
      tracing(
        at,
        'warn',
        'ferriskey::auth::token',
        `token request refused client_id=${pick(random, CLIENTS)} error=invalid_grant description="Code not valid"`
      ),
  },
  {
    id: 'api.http.access',
    source: API,
    weight: 24,
    write: (at, random) => {
      const [method, path, low, high] = pick(random, ROUTES)
      return tracing(
        at,
        'info',
        'ferriskey::http::access',
        `${method} ${path} -> 200 (${whole(random, low, high)} ms)`
      )
    },
  },
  {
    id: 'api.http.denied',
    source: API,
    weight: 1.2,
    write: (at, random) =>
      tracing(
        at,
        'warn',
        'ferriskey::http::access',
        `${pick(random, ['POST /realms/master/protocol/openid-connect/token -> 401', 'GET /admin/realms/master/users -> 403'])} (${whole(random, 2, 9)} ms)`
      ),
  },
  {
    id: 'api.health',
    source: API,
    weight: 6,
    write: (at) => tracing(at, 'info', 'ferriskey::http::health', 'GET /health/ready -> 200'),
  },
  {
    id: 'api.jwks.hit',
    source: API,
    weight: 9,
    write: (at, random) =>
      tracing(
        at,
        'debug',
        'ferriskey::cache::jwks',
        `jwks cache hit realm=master age_s=${whole(random, 1, 280)}`
      ),
  },
  {
    id: 'api.jwt.sign',
    source: API,
    weight: 6,
    write: (at, random) =>
      tracing(
        at,
        'debug',
        'ferriskey::crypto::jwt',
        `signed access token kid=${hex(random, 8)} alg=RS256 ttl_s=300`
      ),
  },
  {
    id: 'api.sql.query',
    source: API,
    weight: 10,
    write: (at, random) =>
      tracing(
        at,
        'trace',
        'sqlx::query',
        `${pick(random, [
          'SELECT * FROM clients WHERE realm_id = $1 AND client_id = $2',
          'SELECT id, username, enabled FROM users WHERE realm_id = $1 AND username = $2',
          'INSERT INTO refresh_tokens (id, user_id, client_id, expires_at) VALUES ($1, $2, $3, $4)',
          'UPDATE user_sessions SET last_seen = $1 WHERE id = $2',
        ])}; rows=${whole(random, 1, 3)} elapsed=${between(random, 0.4, 3.8).toFixed(1)}ms`
      ),
  },
  {
    id: 'api.session.evict',
    source: API,
    weight: 1,
    write: (at, random) =>
      tracing(at, 'info', 'ferriskey::session', `evicted ${whole(random, 2, 31)} expired sessions`),
  },
  {
    id: 'api.jwks.refresh',
    source: API,
    weight: 0.5,
    write: (at) =>
      tracing(at, 'info', 'ferriskey::cache::jwks', 'jwks refreshed realm=master keys=2'),
  },
  {
    id: 'api.cors.reject',
    source: API,
    weight: 0.6,
    write: (at, random) =>
      tracing(
        at,
        'warn',
        'ferriskey::http::cors',
        `rejected preflight origin=${pick(random, ORIGINS)} (not in web_origins for client console)`
      ),
  },
  {
    id: 'api.smtp.sent',
    source: API,
    weight: 0.8,
    write: (at, random) =>
      tracing(
        at,
        'info',
        'ferriskey::mail::smtp',
        `verification email sent to ${pick(random, EMAILS)} message_id=<${hex(random, 12)}@iam.autharie.dev>`
      ),
  },
  {
    id: 'api.rate.limit',
    source: API,
    weight: 0.5,
    write: (at, random) =>
      tracing(
        at,
        'warn',
        'ferriskey::http::limit',
        `rate limit hit ip=${pick(random, IPS)} path=/realms/master/protocol/openid-connect/token limit=100/min`
      ),
  },
  {
    id: 'api.smtp.timeout',
    source: API,
    weight: 0.2,
    write: (at, random) =>
      tracing(
        at,
        'error',
        'ferriskey::mail::smtp',
        `failed to send email to ${pick(random, EMAILS)}: connection timed out (smtp.eu-west.mail:587) after 10s`
      ),
  },
  {
    id: 'api.db.duplicate',
    source: API,
    weight: 0.12,
    write: (at, random) =>
      tracing(
        at,
        'error',
        'ferriskey::http::error',
        `request failed with an unexpected error: Error { kind: Database, source: PgDatabaseError { severity: "ERROR", code: "23505", message: "duplicate key value violates unique constraint \\"user_sessions_pkey\\"", detail: Some("Key (id)=(${hex(random, 8)}-0b1c-4e0a-9d51-3c7a52e1f0aa) already exists."), table: Some("user_sessions"), constraint: Some("user_sessions_pkey") }, request_id: "${hex(random, 12)}" }`
      ),
  },

  {
    id: 'web.access',
    source: WEB,
    weight: 12,
    write: (at, random) =>
      nginxAccess(
        at,
        pick(random, IPS),
        `GET ${pick(random, ASSETS)}`,
        weighted(random, [
          [200, 22],
          [304, 8],
          [404, 1],
        ]),
        whole(random, 240, 184_000)
      ),
  },
  {
    id: 'web.upstream.buffered',
    source: WEB,
    weight: 0.4,
    write: (at, random) =>
      nginxLog(
        at,
        'warn',
        29,
        `*${whole(random, 1000, 1900)} an upstream response is buffered to a temporary file /var/cache/nginx/proxy_temp/3/00/0000000003 while reading upstream, client: ${pick(random, IPS)}, server: iam.autharie.dev, request: "GET /admin/realms/master/users HTTP/1.1"`
      ),
  },
  {
    id: 'web.client.closed',
    source: WEB,
    weight: 0.8,
    write: (at, random) =>
      nginxLog(
        at,
        'info',
        29,
        `*${whole(random, 1000, 1900)} client closed connection while waiting for request, client: ${pick(random, IPS)}, server: 0.0.0.0:8080`
      ),
  },
  {
    id: 'web.upstream.refused',
    source: WEB,
    weight: 0.15,
    write: (at, random) =>
      nginxLog(
        at,
        'error',
        29,
        `*${whole(random, 1000, 1900)} connect() failed (111: Connection refused) while connecting to upstream, client: ${pick(random, IPS)}, server: iam.autharie.dev, request: "GET /realms/master/protocol/openid-connect/certs HTTP/1.1", upstream: "http://10.42.1.12:8080/realms/master/protocol/openid-connect/certs"`
      ),
  },

  {
    id: 'pg.connection',
    source: DB,
    weight: 2,
    write: (at, random) =>
      postgres(
        at,
        'LOG',
        whole(random, 20, 400),
        'connection authorized: user=ferriskey database=ferriskey application_name=ferriskey-api SSL enabled (protocol=TLSv1.3, cipher=TLS_AES_256_GCM_SHA384, bits=256)'
      ),
  },
  {
    id: 'pg.checkpoint.start',
    source: DB,
    weight: 0.6,
    write: (at) => postgres(at, 'LOG', 27, 'checkpoint starting: time'),
  },
  {
    id: 'pg.checkpoint.done',
    source: DB,
    weight: 0.6,
    write: (at, random) =>
      postgres(
        at,
        'LOG',
        27,
        `checkpoint complete: wrote ${whole(random, 80, 640)} buffers (${between(random, 0.5, 4).toFixed(1)}%); 0 WAL file(s) added, 0 removed, ${whole(random, 0, 2)} recycled; write=${between(random, 4, 30).toFixed(3)} s, sync=0.00${whole(random, 1, 9)} s, total=${between(random, 4, 30).toFixed(3)} s`
      ),
  },
  {
    id: 'pg.autovacuum',
    source: DB,
    weight: 0.7,
    write: (at, random) =>
      postgres(
        at,
        'LOG',
        whole(random, 500, 900),
        `automatic vacuum of table "ferriskey.public.user_sessions": index scans: 1, pages: 0 removed, ${whole(random, 120, 480)} remain, ${whole(random, 120, 480)} scanned (100.00% of total)`
      ),
  },
  {
    id: 'pg.slow',
    source: DB,
    weight: 0.3,
    write: (at, random) =>
      postgres(
        at,
        'LOG',
        whole(random, 20, 400),
        `duration: ${between(random, 520, 990).toFixed(3)} ms  execute <unnamed>: SELECT id, username FROM users WHERE realm_id = $1 ORDER BY created_at DESC LIMIT 50`
      ),
  },
  {
    id: 'pg.duplicate',
    source: DB,
    weight: 0.1,
    write: (at, random) =>
      postgres(
        at,
        'ERROR',
        whole(random, 20, 400),
        'duplicate key value violates unique constraint "refresh_tokens_token_hash_key"'
      ),
  },
  {
    id: 'pg.reset',
    source: DB,
    weight: 0.25,
    write: (at, random) =>
      postgres(
        at,
        'WARNING',
        whole(random, 20, 400),
        'could not receive data from client: Connection reset by peer'
      ),
  },

  // The incident. Weight zero: these are placed by hand in `incident`.
  {
    id: 'api.pool.timeout',
    source: API,
    weight: 0,
    write: (at) =>
      tracing(
        at,
        'warn',
        'sqlx::pool::inner',
        'pool timed out while waiting for an open connection (acquire_timeout=5s, size=10, idle=0)'
      ),
  },
  {
    id: 'api.http.unavailable',
    source: API,
    weight: 0,
    write: (at, random) =>
      tracing(
        at,
        'error',
        'ferriskey::http::error',
        `POST /realms/master/protocol/openid-connect/token -> 503 service unavailable: pool timed out (${whole(random, 5001, 5012)} ms)`
      ),
  },
  {
    id: 'api.http.panic',
    source: API,
    weight: 0,
    write: (at, random) =>
      tracing(
        at,
        'error',
        'ferriskey::http::error',
        `request failed with an unexpected error: Error { kind: Database, source: PoolTimedOut, context: "acquire connection for refresh token rotation", realm: "master", client_id: "console", request_id: "${hex(random, 12)}", retry_after_s: 5 }`
      ),
  },
  {
    id: 'api.pool.recovered',
    source: API,
    weight: 0,
    write: (at) => tracing(at, 'info', 'ferriskey::db', 'connection pool recovered size=10 idle=6'),
  },
  {
    id: 'web.upstream.timeout',
    source: WEB,
    weight: 0,
    write: (at, random) =>
      nginxLog(
        at,
        'error',
        29,
        `*${whole(random, 1900, 2100)} upstream timed out (110: Operation timed out) while reading response header from upstream, client: ${pick(random, IPS)}, server: iam.autharie.dev, request: "POST /realms/master/protocol/openid-connect/token HTTP/1.1", upstream: "http://10.42.1.12:8080/realms/master/protocol/openid-connect/token"`
      ),
  },
  {
    id: 'pg.slots.fatal',
    source: DB,
    weight: 0,
    write: (at, random) =>
      postgres(
        at,
        'FATAL',
        whole(random, 1000, 1400),
        'remaining connection slots are reserved for roles with the SUPERUSER attribute'
      ),
  },
  {
    id: 'pg.slow.update',
    source: DB,
    weight: 0,
    write: (at, random) =>
      postgres(
        at,
        'LOG',
        whole(random, 20, 400),
        `duration: ${between(random, 4100, 4900).toFixed(3)} ms  execute <unnamed>: UPDATE user_sessions SET last_seen = $1 WHERE realm_id = $2`
      ),
  },
]

const BY_ID = new Map(TEMPLATES.map((template) => [template.id, template]))
const BACKGROUND = TEMPLATES.filter((template) => template.weight > 0)

function eventFrom(template: Template, at: number, random: Random): LogEvent {
  return { at, source: template.source, signature: template.id, ...template.write(at, random) }
}

function draw(at: number, random: Random): LogEvent {
  return eventFrom(
    weighted(
      random,
      BACKGROUND.map((template) => [template, template.weight] as const)
    ),
    at,
    random
  )
}

/** Busy lately, thinner the further back, as an index that keeps 30 days looks. */
const BANDS = [
  { from: 0, to: HOUR, perMinute: 14 },
  { from: HOUR, to: DAY, perMinute: 4 },
  { from: DAY, to: 7 * DAY, perMinute: 0.5 },
  { from: 7 * DAY, to: 30 * DAY, perMinute: 0.1 },
]

/**
 * A connection pool that ran dry about twenty minutes ago, and the lines it
 * left on three containers.
 */
function incident(now: number, random: Random): LogEvent[] {
  const events: LogEvent[] = []
  const add = (id: string, agoFrom: number, agoTo: number, count: number) => {
    const template = BY_ID.get(id)
    if (!template) return
    for (let index = 0; index < count; index += 1) {
      events.push(eventFrom(template, now - between(random, agoTo, agoFrom), random))
    }
  }

  add('pg.slow.update', 25.5 * MINUTE, 24.5 * MINUTE, 1)
  add('api.pool.timeout', 24.5 * MINUTE, 21.7 * MINUTE, 44)
  add('api.http.unavailable', 24.2 * MINUTE, 21.9 * MINUTE, 31)
  add('web.upstream.timeout', 24 * MINUTE, 22.5 * MINUTE, 9)
  add('pg.slots.fatal', 23.9 * MINUTE, 23 * MINUTE, 2)
  add('pg.reset', 23.4 * MINUTE, 21.8 * MINUTE, 3)
  add('api.http.panic', 22.7 * MINUTE, 22.6 * MINUTE, 1)
  add('api.pool.recovered', 21.4 * MINUTE, 21.3 * MINUTE, 1)

  // An older, smaller one: the mail relay went away for a few minutes.
  const smtp = BY_ID.get('api.smtp.timeout')
  if (smtp) {
    for (let index = 0; index < 6; index += 1) {
      events.push(eventFrom(smtp, now - 2 * DAY - 3 * HOUR + index * 40_000, random))
    }
  }

  return events
}

/** Every line the index holds, oldest first. The same on every load, anchored to `now`. */
export function buildLogEvents(now: number): LogEvent[] {
  const random = seeded(20261024)
  const events: LogEvent[] = []

  for (const band of BANDS) {
    const count = Math.round((band.perMinute * (band.to - band.from)) / MINUTE)
    for (let index = 0; index < count; index += 1) {
      events.push(draw(now - between(random, band.from, band.to), random))
    }
  }

  events.push(...incident(now, random))

  return events.sort((left, right) => left.at - right.at)
}

/** One more line, for the live tail to append. Deterministic in `index`. */
export function liveEvent(index: number, at: number): LogEvent {
  return draw(at, seeded(7000 + index))
}

export function toLogLine(event: LogEvent): LogLine {
  return { at: new Date(event.at).toISOString(), source: event.source, message: event.raw }
}

export function toHit(event: LogEvent, deploymentId: string): Schemas.LogSearchHit {
  return {
    deployment_id: deploymentId,
    level: event.level,
    message: event.message,
    source: event.source,
    timestamp: new Date(event.at).toISOString(),
  }
}
