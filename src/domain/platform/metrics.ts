import type { Pt } from '@/lib/seeded'

import { genAt, lowResolution, type Window } from './range'

export type ActivityMetric = {
  key: string
  label: string
  unit: string
  perDay: number
  direction: 1 | -1
  unique: boolean
  lowResolution: boolean
}

const metric = (
  key: string,
  label: string,
  unit: string,
  perDay: number,
  direction: 1 | -1,
  unique: boolean,
  lowResolution: boolean
): ActivityMetric => ({ key, label, unit, perDay, direction, unique, lowResolution })

export const ACTIVITY_METRICS: ActivityMetric[] = [
  metric('sig', 'Sign-ins', 'sign-ins', 31000, 1, false, false),
  metric('usr', 'Active users', 'active users', 9400, 1, true, false),
  metric('req', 'API requests', 'requests', 210000, 1, false, false),
  metric('dep', 'Deployments created', 'deployments', 14, 1, false, true),
  metric('tix', 'Support tickets', 'tickets', 22, -1, false, true),
  metric('fail', 'Failed provisions', 'failures', 3, -1, false, true),
]

export const ACTIVITY_KEYS = ACTIVITY_METRICS.map((m) => m.key)

export const activityValue = (m: ActivityMetric, days: number): number =>
  m.unique
    ? Math.round(38000 * Math.pow(days / 30, 0.45))
    : Math.max(0, Math.round(m.perDay * days))

export const activityDelta = (m: ActivityMetric, days: number): number =>
  (((m.key.charCodeAt(1) * 37 + Math.round(days)) % 25) - 9) / 2

export const activitySeed = (key: string, w: Window): number =>
  key.split('').reduce((acc, c) => acc * 31 + c.charCodeAt(0), 7) +
  Math.round(w.days * 7) +
  (Math.round(w.a / 864e5) % 89)

export function activitySeries(m: ActivityMetric, w0: Window) {
  const w = lowResolution(w0, m.lowResolution)
  return { w, pts: genAt(w.b, w.n, w.step, activityValue(m, w.days), activitySeed(m.key, w)) }
}

export function overviewTiles(w: Window) {
  const lw = lowResolution(w, true)
  const actions = genAt(lw.b, lw.n, lw.step, Math.round(4 * w.days), activitySeed('act', lw))
  const cpu = genAt(w.b, w.n, w.step, w.n * 70, activitySeed('cpu', w)).map((p) => ({
    t: p.t,
    v: Math.min(96, Math.max(38, p.v - 10)),
  }))
  const provisioning = genAt(w.b, w.n, w.step, w.n * 9, activitySeed('prov', w))
  const average = (pts: Pt[]) => Math.round(pts.reduce((acc, p) => acc + p.v, 0) / pts.length)
  return {
    actions,
    actionTotal: actions.reduce((acc, p) => acc + p.v, 0),
    cpu,
    cpuAverage: average(cpu),
    provisioning,
    provisioningAverage: average(provisioning),
  }
}
