import type { Schemas } from '@/api/api.client'

export type UpgradeToggles = { auto: boolean; minor: boolean }
export type ToggleKey = 'auto' | 'minor'

export const togglesOf = (policy: Schemas.AutoUpgradePolicy): UpgradeToggles => ({
  auto: policy !== 'manual',
  minor: policy === 'patch_and_minor',
})

export function policyFor({ auto, minor }: UpgradeToggles): Schemas.AutoUpgradePolicy {
  if (!auto) return 'manual'
  return minor ? 'patch_and_minor' : 'patch'
}

export function policyAfterToggle(
  current: Schemas.AutoUpgradePolicy,
  key: ToggleKey,
  on: boolean
): Schemas.AutoUpgradePolicy {
  const now = togglesOf(current)
  if (key === 'auto') return policyFor({ auto: on, minor: on && now.minor })
  return policyFor({ auto: now.auto, minor: on })
}

export const DEFAULT_ZONE = 'Europe/Paris'
export const WINDOW_MINUTES = 120

type WindowChoice = { value: string; day: string; start: string; label: string }

const DAY_NAMES: Record<string, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
}

export const DAY_OPTIONS = Object.entries(DAY_NAMES).map(([value, label]) => ({ value, label }))

export const normalizeDay = (day: string): string => day.trim().slice(0, 3).toLowerCase()

export const normalizeTime = (time: string): string => {
  const [h = '0', m = '0'] = time.trim().split(':')
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`
}

export const dayName = (day: string) => DAY_NAMES[normalizeDay(day)] ?? day

const pad = (n: number) => String(n).padStart(2, '0')

export function endOf(start: string, minutes: number): string {
  const [h = 0, m = 0] = start.split(':').map(Number)
  const total = (h * 60 + m + minutes) % (24 * 60)
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}

const choice = (rawDay: string, rawStart: string, minutes: number): WindowChoice => {
  const day = normalizeDay(rawDay)
  const start = normalizeTime(rawStart)
  return {
    value: `${day}-${start.slice(0, 2)}`,
    day,
    start,
    label: `${dayName(day)} ${start}–${endOf(start, minutes)}`,
  }
}

const STANDARD = [choice('sun', '03:00', WINDOW_MINUTES), choice('sat', '02:00', WINDOW_MINUTES)]

export function windowOptions(window: Schemas.MaintenanceWindow | null | undefined) {
  const options = STANDARD.map(({ value, label }) => ({ value, label }))
  if (!window) return options
  const current = windowSelect(window)
  if (options.some((o) => o.value === current)) return options
  const extra = choice(window.day, window.start, window.duration)
  return [...options, { value: extra.value, label: extra.label }]
}

export const windowSelect = (window: Schemas.MaintenanceWindow | null | undefined): string =>
  window ? `${normalizeDay(window.day)}-${normalizeTime(window.start).slice(0, 2)}` : ''

export function windowRequest(
  value: string,
  window: Schemas.MaintenanceWindow | null | undefined
): Schemas.MaintenanceWindowRequest | null {
  if (window && windowSelect(window) === value) {
    return windowFromView(window)
  }
  const hit = STANDARD.find((c) => c.value === value)
  return hit
    ? { day: hit.day, start: hit.start, minutes: WINDOW_MINUTES, timezone: DEFAULT_ZONE }
    : null
}

export function windowFromView(
  window: Schemas.MaintenanceWindow | null | undefined
): Schemas.MaintenanceWindowRequest | null {
  return window
    ? {
        day: normalizeDay(window.day),
        start: normalizeTime(window.start),
        minutes: window.duration,
        timezone: window.timezone,
      }
    : null
}

const split = (version: string): { numbers: number[]; pre: string[] } => {
  const [core = '', ...rest] = version.split('+')[0]!.split('-')
  return {
    numbers: core.split('.').map((p) => Number.parseInt(p, 10) || 0),
    pre: rest.length > 0 ? rest.join('-').split('.') : [],
  }
}

const compareIdentifier = (a: string, b: string): number => {
  const x = /^\d+$/.test(a)
  const y = /^\d+$/.test(b)
  if (x && y) return Math.sign(Number(a) - Number(b))
  if (x) return -1
  if (y) return 1
  return a < b ? -1 : a > b ? 1 : 0
}

export function compareVersions(a: string, b: string): number {
  const x = split(a)
  const y = split(b)
  for (let i = 0; i < Math.max(x.numbers.length, y.numbers.length); i += 1) {
    const d = (x.numbers[i] ?? 0) - (y.numbers[i] ?? 0)
    if (d !== 0) return d < 0 ? -1 : 1
  }
  if (x.pre.length === 0 && y.pre.length === 0) return 0
  if (x.pre.length === 0) return 1
  if (y.pre.length === 0) return -1
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i += 1) {
    const l = x.pre[i]
    const r = y.pre[i]
    if (l === undefined) return -1
    if (r === undefined) return 1
    const d = compareIdentifier(l, r)
    if (d !== 0) return d
  }
  return 0
}

export type NextRelease = {
  version: string
  notes: string[]
  risk: Schemas.BreakingRisk
}

export function nextRelease(
  availability: ReadonlyArray<Schemas.ReleaseAvailability>,
  current: string
): NextRelease | null {
  const ahead = availability
    .filter((r) => r.eligible && compareVersions(r.id.version, current) > 0)
    .sort((a, b) => compareVersions(b.id.version, a.id.version))[0]
  if (!ahead) return null
  return { version: ahead.id.version, notes: notesLines(ahead.notes), risk: ahead.risk }
}

export const notesLines = (notes: string): string[] =>
  notes
    .split('\n')
    .map((line) => line.replace(/^\s*[-*•]\s*/, '').trim())
    .filter(Boolean)

const zoneParts = (instant: Date, timeZone: string) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(instant)
  const read = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    minutes: read('hour') * 60 + read('minute'),
  }
}

const safeZone = (zone: string): string => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return zone
  } catch {
    return 'UTC'
  }
}

export function nextWindowLabel(
  window: Schemas.MaintenanceWindow | null | undefined,
  now: Date
): string {
  if (!window) return 'no window set'
  const zone = safeZone(window.timezone)
  const start = normalizeTime(window.start)
  const [h = 0, m = 0] = start.split(':').map(Number)
  const local = zoneParts(now, zone)
  const todayUtc = Date.UTC(local.year, local.month - 1, local.day)
  const today = (new Date(todayUtc).getUTCDay() + 6) % 7
  const target = Object.keys(DAY_NAMES).indexOf(normalizeDay(window.day))
  let ahead = (target - today + 7) % 7
  if (ahead === 0 && local.minutes >= h * 60 + m) ahead = 7
  const label = new Date(todayUtc + ahead * 864e5).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
  return `${label.replace(',', '')} ${start}`
}
