import type { Schemas } from '@/api/api.client'

export type Hosting = 'shared' | 'dedicated'

const DEDICATED: ReadonlyArray<Schemas.Offer> = ['dev', 'starter', 'private']

export const hostingOf = (profile: Schemas.Offer): Hosting =>
  DEDICATED.includes(profile) ? 'dedicated' : 'shared'

export const buildsItsCluster = (profile: Schemas.Offer): boolean =>
  profile === 'dev' || profile === 'starter'

const LABELS: Record<Hosting, string> = {
  shared: 'Shared cluster',
  dedicated: 'Dedicated cluster',
}

export const hostingLabel = (profile: Schemas.Offer): string => LABELS[hostingOf(profile)]
