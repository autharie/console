import { MAX_ENTRIES, isRedirectUri, isWebOrigin, type ApplicationKind } from './application-form'
import type { TechLogoId } from '../data/tech-logos'

export type FlowStep = 'application' | 'access' | 'done'

export type CardGlyph = 'terminal'

export type KindCard = {
  kind: ApplicationKind
  title: string
  description: string
  logos: readonly TechLogoId[]
  glyphs: readonly CardGlyph[]
  pills: readonly string[]
}

export const KIND_CARDS: ReadonlyArray<KindCard> = [
  {
    kind: 'spa',
    title: 'Single-page app',
    description: 'Runs in the browser and signs in with PKCE. It holds no secret.',
    logos: ['react', 'vue', 'svelte', 'angular', 'solid', 'flutter'],
    glyphs: [],
    pills: [],
  },
  {
    kind: 'web',
    title: 'Web server',
    description: 'Renders pages on the server and keeps a client secret.',
    logos: ['laravel', 'symfony', 'rails', 'django', 'spring', 'adonis'],
    glyphs: [],
    pills: ['Axum'],
  },
  {
    kind: 'native',
    title: 'Native app',
    description: 'Mobile or desktop. Signs in with PKCE and a custom URL scheme.',
    logos: ['apple', 'android', 'tauri', 'flutter'],
    glyphs: [],
    pills: ['Windows', 'Linux'],
  },
  {
    kind: 'm2m',
    title: 'Machine to machine',
    description: 'No user involved. A service gets tokens with its client ID and secret.',
    logos: ['actions', 'docker', 'terraform'],
    glyphs: ['terminal'],
    pills: ['Cron', 'Worker'],
  },
]

export const kindTitle = (kind: ApplicationKind): string =>
  KIND_CARDS.find((card) => card.kind === kind)?.title ?? kind

export const needsAccess = (kind: ApplicationKind): boolean => kind !== 'm2m'

export const primaryLabel = (kind: ApplicationKind): string =>
  needsAccess(kind) ? 'Continue' : 'Create application'

export type StepperItem = { label: string; status: 'done' | 'current' | 'todo' }

export function stepperItems(kind: ApplicationKind, step: FlowStep): StepperItem[] {
  const second = needsAccess(kind) ? 'Access' : 'Ready'
  if (step === 'access') {
    return [
      { label: 'Application', status: 'done' },
      { label: second, status: 'current' },
    ]
  }
  return [
    { label: 'Application', status: 'current' },
    { label: second, status: 'todo' },
  ]
}

export type EntryValidator = (value: string) => string | null

export const redirectValidator =
  (kind: ApplicationKind): EntryValidator =>
  (value) => {
    if (isRedirectUri(value, kind)) return null
    return kind === 'native'
      ? 'Use https://, http://localhost or a custom scheme like app://callback.'
      : 'Use a full https:// URL. Plain http is only accepted for localhost.'
  }

export const originValidator: EntryValidator = (value) =>
  isWebOrigin(value)
    ? null
    : 'Use an origin without a path, like https://app.example.com. Plain http is only accepted for localhost.'

export type AddResult = { entries: string[]; error: string | null; added: boolean }

export function addEntry(
  entries: readonly string[],
  raw: string,
  validate: EntryValidator,
  max = MAX_ENTRIES
): AddResult {
  const value = raw.trim()
  const same = [...entries]
  if (!value) return { entries: same, error: null, added: false }
  if (entries.includes(value)) {
    return { entries: same, error: `${value} is already in the list.`, added: false }
  }
  if (entries.length >= max) {
    return { entries: same, error: `At most ${max} entries.`, added: false }
  }
  const error = validate(value)
  if (error) return { entries: same, error, added: false }
  return { entries: [...entries, value], error: null, added: true }
}

export const removeEntry = (entries: readonly string[], value: string): string[] =>
  entries.filter((entry) => entry !== value)

export const isLocalEntry = (value: string): boolean => /^http:\/\//i.test(value)

export function maskSecret(secret: string, shown: boolean): string {
  return shown ? secret : '•'.repeat(secret.length)
}

export const MAX_CLIENT_ID = 63

export function slugifyClientId(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, MAX_CLIENT_ID)
    .replace(/-+$/, '')
}

export function clientIdError(value: string): string | null {
  if (!value) return 'Give the application a client ID'
  if (!/^[a-z0-9][a-z0-9_-]{0,62}$/.test(value)) {
    return `Use 1 to ${MAX_CLIENT_ID} lowercase letters, digits, hyphens or underscores, starting with a letter or digit.`
  }
  return null
}

export type ClientIdState = { value: string; manual: boolean }

export const followName = (state: ClientIdState, name: string): ClientIdState =>
  state.manual ? state : { value: slugifyClientId(name), manual: false }

export const editClientId = (value: string): ClientIdState => ({
  value,
  manual: true,
})

export const isClientIdRejection = (message: string): boolean =>
  /client[ _-]?id/i.test(message) && /already|in use|exists|taken|duplicate|invalid/i.test(message)
