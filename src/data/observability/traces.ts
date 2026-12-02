import type { Schemas } from '@/api/api.client'
import { DAY, HOUR, MINUTE, between, hex, seeded, weighted, type Random } from './seeded'

type Status = 'ok' | 'error' | 'unset'
type Kind = 'server' | 'client' | 'internal'

const API = 'ferriskey-api'
const CORE = 'ferriskey-core'
const DB = 'postgres'
const MAILER = 'mailer'

/** One span before it has ids and a clock. Offsets are from the start of the trace, in ms. */
interface Node {
  service: string
  kind: Kind
  name: string
  offset: number
  duration: number
  status: Status
  message: string
  children: Node[]
}

function node(
  service: string,
  kind: Kind,
  name: string,
  offset: number,
  duration: number,
  options: { status?: Status; message?: string; children?: Node[] } = {}
): Node {
  return {
    service,
    kind,
    name,
    offset,
    duration,
    // A database client span says nothing about success unless it failed.
    status: options.status ?? (kind === 'client' ? 'unset' : 'ok'),
    message: options.message ?? '',
    children: options.children ?? [],
  }
}

type Build = (random: Random) => Node

const tokenExchange: Build = (random) => {
  const total = between(random, 14, 40)

  return node(API, 'server', 'POST /realms/{realm}/protocol/openid-connect/token', 0, total, {
    children: [
      node(CORE, 'internal', 'auth.validate_client', 0.6, total * 0.3, {
        children: [node(DB, 'client', 'SELECT clients', 0.9, between(random, 1.2, 3.5))],
      }),
      node(CORE, 'internal', 'jwt.sign', total * 0.4, between(random, 2, 5)),
      node(DB, 'client', 'INSERT refresh_tokens', total * 0.65, between(random, 1.8, 4.2)),
    ],
  })
}

const loginSubmit =
  (succeeds: boolean): Build =>
  (random) => {
    const total = between(random, 120, 185)
    const hashing = total - 34

    return node(API, 'server', 'POST /realms/{realm}/login-actions/authenticate', 0, total, {
      status: succeeds ? 'ok' : 'error',
      message: succeeds ? '' : 'invalid_credentials',
      children: [
        node(DB, 'client', 'SELECT users', 1.5, between(random, 1.6, 3.4)),
        node(CORE, 'internal', 'password.verify (argon2id)', 6, hashing, {
          status: succeeds ? 'ok' : 'error',
          message: succeeds ? '' : 'password mismatch',
        }),
        ...(succeeds
          ? [
              node(DB, 'client', 'INSERT user_sessions', total - 24, between(random, 2, 4)),
              node(CORE, 'internal', 'jwt.sign', total - 18, between(random, 2, 5)),
            ]
          : []),
      ],
    })
  }

const userinfo: Build = (random) => {
  const total = between(random, 4, 9)

  return node(API, 'server', 'GET /realms/{realm}/protocol/openid-connect/userinfo', 0, total, {
    children: [
      node(CORE, 'internal', 'jwt.verify', 0.3, between(random, 0.4, 1)),
      node(DB, 'client', 'SELECT users', 1.4, between(random, 1.2, 2.4)),
    ],
  })
}

const jwks: Build = (random) => {
  const total = between(random, 0.8, 2.5)

  return node(API, 'server', 'GET /realms/{realm}/protocol/openid-connect/certs', 0, total, {
    children: [node(CORE, 'internal', 'cache.get jwks', 0.1, 0.1)],
  })
}

const listUsers: Build = (random) => {
  const total = between(random, 22, 62)

  return node(API, 'server', 'GET /admin/realms/{realm}/users', 0, total, {
    children: [
      node(CORE, 'internal', 'authz.check_permission', 0.4, between(random, 1.5, 3.5)),
      node(DB, 'client', 'SELECT users', 4.5, total * 0.55),
      node(DB, 'client', 'SELECT count(*) users', total * 0.65, between(random, 3, 7)),
    ],
  })
}

const verificationEmail: Build = (random) => {
  const mail = between(random, 60, 340)

  return node(
    API,
    'server',
    'POST /admin/realms/{realm}/users/{id}/send-verify-email',
    0,
    mail + 12,
    {
      children: [
        node(CORE, 'internal', 'template.render', 1, between(random, 1.5, 3)),
        node(MAILER, 'client', 'smtp.send', 6, mail),
      ],
    }
  )
}

const mailTimeout: Build = (random) =>
  node(API, 'server', 'POST /admin/realms/{realm}/users/{id}/send-verify-email', 0, 10_020, {
    status: 'error',
    message: 'mail relay unreachable',
    children: [
      node(CORE, 'internal', 'template.render', 1, between(random, 1.5, 3)),
      node(MAILER, 'client', 'smtp.send', 6, 10_005, {
        status: 'error',
        message: 'connection timed out (smtp.eu-west.mail:587)',
      }),
    ],
  })

const BACKGROUND: readonly (readonly [Build, number])[] = [
  [tokenExchange, 40],
  [loginSubmit(true), 17],
  [loginSubmit(false), 3],
  [userinfo, 12],
  [jwks, 14],
  [listUsers, 8],
  [verificationEmail, 3],
  [mailTimeout, 0.6],
]

/** Wait for a pooled connection that never comes. */
const starved: Build = (random) => {
  const waited = between(random, 5001, 5012)

  return node(API, 'server', 'POST /realms/{realm}/protocol/openid-connect/token', 0, waited + 4, {
    status: 'error',
    message: 'service unavailable: pool timed out',
    children: [
      node(CORE, 'internal', 'auth.validate_client', 0.6, waited + 2, {
        status: 'error',
        children: [
          node(CORE, 'client', 'db.acquire', 0.8, waited, {
            status: 'error',
            message: 'pool timed out while waiting for an open connection',
          }),
        ],
      }),
    ],
  })
}

/** The same wait, but a connection came free in time. */
const stalled: Build = (random) => {
  const waited = between(random, 1800, 3100)

  return node(API, 'server', 'POST /realms/{realm}/protocol/openid-connect/token', 0, waited + 22, {
    children: [
      node(CORE, 'internal', 'auth.validate_client', 0.6, waited + 4, {
        children: [
          node(CORE, 'client', 'db.acquire', 0.8, waited),
          node(DB, 'client', 'SELECT clients', waited + 1.2, between(random, 1.5, 3.5)),
        ],
      }),
      node(CORE, 'internal', 'jwt.sign', waited + 8, between(random, 2, 5)),
      node(DB, 'client', 'INSERT refresh_tokens', waited + 14, between(random, 2, 6)),
    ],
  })
}

function flatten(
  spec: Node,
  start: number,
  traceId: string,
  parentId: string,
  deploymentId: string,
  random: Random,
  into: Schemas.SpanHit[]
) {
  const spanId = hex(random, 16)

  into.push({
    deployment_id: deploymentId,
    trace_id: traceId,
    span_id: spanId,
    parent_span_id: parentId,
    service_name: spec.service,
    name: spec.name,
    kind: spec.kind,
    start_timestamp: new Date(Math.round(start + spec.offset)).toISOString(),
    duration_nanos: Math.round(spec.duration * 1_000_000),
    status_code: spec.status,
    status_message: spec.message,
  })

  for (const child of spec.children) {
    flatten(child, start, traceId, spanId, deploymentId, random, into)
  }
}

/** Busy lately, thinner the further back, like the log index. */
const BANDS = [
  { from: 0, to: HOUR, perMinute: 0.6 },
  { from: HOUR, to: DAY, perMinute: 0.15 },
  { from: DAY, to: 7 * DAY, perMinute: 0.03 },
  { from: 7 * DAY, to: 30 * DAY, perMinute: 0.006 },
]

export interface TraceCorpus {
  /** Newest trace first; each trace's spans in call order, parent before child. */
  traces: Schemas.SpanHit[][]
}

const corpora = new Map<string, TraceCorpus>()
const byTraceId = new Map<string, Schemas.SpanHit[]>()

function build(now: number, deploymentId: string): TraceCorpus {
  const random = seeded(31337)
  const starts: { at: number; build: Build }[] = []

  for (const band of BANDS) {
    const count = Math.round((band.perMinute * (band.to - band.from)) / MINUTE)
    for (let index = 0; index < count; index += 1) {
      starts.push({
        at: now - between(random, band.from, band.to),
        build: weighted(random, BACKGROUND),
      })
    }
  }

  // The pool that ran dry about twenty minutes ago: ten token requests that
  // waited out their five seconds, and three that squeaked through late.
  for (let index = 0; index < 10; index += 1) {
    starts.push({ at: now - between(random, 21.9 * MINUTE, 24.2 * MINUTE), build: starved })
  }
  for (let index = 0; index < 3; index += 1) {
    starts.push({ at: now - between(random, 21.6 * MINUTE, 24.5 * MINUTE), build: stalled })
  }

  const traces = starts
    .sort((left, right) => right.at - left.at)
    .map(({ at, build: make }) => {
      const traceId = hex(random, 32)
      const spans: Schemas.SpanHit[] = []
      flatten(make(random), at, traceId, '', deploymentId, random, spans)
      byTraceId.set(traceId, spans)
      return spans
    })

  return { traces }
}

/** Built once per deployment, so the same trace id keeps meaning the same trace. */
export function traceCorpus(deploymentId: string): TraceCorpus {
  const known = corpora.get(deploymentId)
  if (known) return known

  const made = build(Date.now(), deploymentId)
  corpora.set(deploymentId, made)
  return made
}

export function traceById(traceId: string): Schemas.SpanHit[] {
  return byTraceId.get(traceId) ?? []
}

export interface TraceQuery {
  now: number
  windowMinutes: number
  serviceName: string
  statusCode: string
  text: string
}

const MAX_HITS = 200
const BUCKETS = 60

function countBy(values: string[]): Schemas.TraceFacetBucket[] {
  const counts = new Map<string, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)

  return [...counts].map(([value, count]) => ({ value, count }))
}

export function searchTraces(corpus: TraceCorpus, query: TraceQuery): Schemas.TraceSearchResult {
  const from = query.now - query.windowMinutes * MINUTE
  const wanted = query.text.trim().toLowerCase()

  const found = corpus.traces.flatMap((spans) =>
    spans.filter((span) => {
      const at = Date.parse(span.start_timestamp)

      return (
        at >= from &&
        at < query.now &&
        (query.serviceName === '' || span.service_name === query.serviceName) &&
        (query.statusCode === '' || span.status_code === query.statusCode) &&
        (wanted === '' || span.name.toLowerCase().includes(wanted))
      )
    })
  )

  const width = (query.now - from) / BUCKETS
  const counts = new Array<number>(BUCKETS).fill(0)
  for (const span of found) {
    const slot = Math.floor((Date.parse(span.start_timestamp) - from) / width)
    counts[Math.min(BUCKETS - 1, Math.max(0, slot))] += 1
  }

  return {
    total_hits: found.length,
    hits: found.slice(0, MAX_HITS),
    buckets: counts.map((count, index) => ({
      start: new Date(from + index * width).toISOString(),
      count,
    })),
    facets: {
      service_name: countBy(found.map((span) => span.service_name)),
      status_code: countBy(found.map((span) => span.status_code)),
    },
  }
}
