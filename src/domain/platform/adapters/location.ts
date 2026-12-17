import type { Schemas } from '@/api/api.client'

export type Location = {
  key: string
  provider: Schemas.Provider
  region: string
  open: boolean
  maxClusters: number | null
  clustersInUse: number
  full: boolean
}

export type LocationForm = { provider: string; region: string; open: boolean; cap: string }

export type LocationErrors = { provider?: string; region?: string; cap?: string }

export type LocationValues = {
  provider: Schemas.Provider
  region: string
  open: boolean
  maxClusters: number | null
}

export const REGION_MAX = 63

export const NO_CAP = 'No cap'

const REGION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]*$/

const CAP_PATTERN = /^\d{1,9}$/

export const locationKey = (provider: string, region: string) => `${provider}/${region}`

export const isFull = (maxClusters: number | null, clustersInUse: number) =>
  maxClusters !== null && clustersInUse >= maxClusters

export function toLocation(view: Schemas.LocationView): Location {
  const maxClusters = view.max_clusters ?? null
  return {
    key: locationKey(view.provider, view.region),
    provider: view.provider,
    region: view.region,
    open: view.open,
    maxClusters,
    clustersInUse: view.clusters_in_use,
    full: isFull(maxClusters, view.clusters_in_use),
  }
}

export const toLocations = (views: ReadonlyArray<Schemas.LocationView>): Location[] =>
  views.map(toLocation).sort((a, b) => a.key.localeCompare(b.key))

export const clustersText = (count: number) => `${count} ${count === 1 ? 'cluster' : 'clusters'}`

export const usageText = (location: Location) =>
  location.maxClusters === null
    ? `${clustersText(location.clustersInUse)}, no cap`
    : `${location.clustersInUse} / ${location.maxClusters}`

/** The share of the cap in use, from 0 to 1, or null without a cap. */
export function usageShare(location: Location): number | null {
  if (location.maxClusters === null) return null
  if (location.maxClusters === 0) return 1
  return Math.min(1, location.clustersInUse / location.maxClusters)
}

export const fullText = (location: Location) =>
  `Full (${location.clustersInUse}/${location.maxClusters ?? '—'})`

export const emptyLocationForm = (provider = ''): LocationForm => ({
  provider,
  region: '',
  open: true,
  cap: '',
})

export const formFromLocation = (location: Location): LocationForm => ({
  provider: location.provider,
  region: location.region,
  open: location.open,
  cap: location.maxClusters === null ? '' : String(location.maxClusters),
})

export const parseCap = (cap: string): number | null | undefined => {
  const text = cap.trim()
  if (!text) return null
  return CAP_PATTERN.test(text) ? Number(text) : undefined
}

export function validateLocation(
  form: LocationForm,
  providers: ReadonlyArray<Schemas.Provider>,
  taken: ReadonlyArray<string> = []
): { errors: LocationErrors } | { values: LocationValues } {
  const errors: LocationErrors = {}
  const provider = providers.find((candidate) => candidate === form.provider)
  const region = form.region.trim()
  const maxClusters = parseCap(form.cap)

  if (!provider) errors.provider = 'Choose a provider'
  if (!region) errors.region = 'Enter a region'
  else if (region.length > REGION_MAX || !REGION_PATTERN.test(region)) {
    errors.region = 'Use letters, digits and dashes, as the provider names the region'
  } else if (provider && taken.includes(locationKey(provider, region))) {
    errors.region = 'This location already exists. Edit it instead.'
  }
  if (maxClusters === undefined) errors.cap = 'Enter a whole number, 0 or more, or leave it empty'

  if (!provider || errors.region || maxClusters === undefined) return { errors }
  return { values: { provider, region, open: form.open, maxClusters } }
}

/** Why the cap typed leaves the location full at once, or null when it does not. */
export function capWarning(cap: string, clustersInUse: number): string | null {
  const maxClusters = parseCap(cap)
  if (maxClusters === null || maxClusters === undefined || maxClusters >= clustersInUse) return null
  return `${clustersText(clustersInUse)} already run here, more than this cap. The location becomes full: no new cluster is built there, and the ones already built keep running.`
}

export const toSetRequest = (values: LocationValues): Schemas.SetLocationRequest => ({
  open: values.open,
  max_clusters: values.maxClusters,
})

/** Why the location cannot be removed, or null when it can. */
export const removeBlocker = (location: Location): string | null =>
  location.clustersInUse > 0
    ? `${clustersText(location.clustersInUse)} still ${location.clustersInUse === 1 ? 'runs' : 'run'} here. Close the location instead, or remove its clusters first.`
    : null

export type BuildChoice = { key: string; region: string; label: string; disabled: boolean }

export const buildChoices = (locations: ReadonlyArray<Location>): BuildChoice[] =>
  locations
    .filter((location) => location.open)
    .map((location) => ({
      key: location.key,
      region: location.region,
      label: location.full ? `${location.key} · ${fullText(location)}` : location.key,
      disabled: location.full,
    }))

type LocationState = { open: boolean; maxClusters: number | null }

function stateOf(value: unknown): LocationState | null {
  if (typeof value !== 'object' || value === null || !('open' in value)) return null
  const cap = 'max_clusters' in value ? value.max_clusters : null
  return { open: value.open === true, maxClusters: typeof cap === 'number' ? cap : null }
}

const capLine = (maxClusters: number | null) =>
  maxClusters === null ? 'no cap' : `cap ${maxClusters}`

const stateLine = (state: LocationState) =>
  `${state.open ? 'open' : 'closed'}, ${capLine(state.maxClusters)}`

/** What a `location.set` or `location.removed` entry changed, or null when it is not readable. */
export function locationChange(change: Schemas.AuditChange | null | undefined): string | null {
  if (!change) return null
  const before = stateOf(change.before)
  const after = stateOf(change.after)
  if (!before && after) return `added: ${stateLine(after)}`
  if (before && !after) return `was ${stateLine(before)}`
  if (!before || !after) return null
  const parts = [
    before.open === after.open
      ? null
      : `${before.open ? 'open' : 'closed'} → ${after.open ? 'open' : 'closed'}`,
    before.maxClusters === after.maxClusters
      ? null
      : before.maxClusters !== null && after.maxClusters !== null
        ? `cap ${before.maxClusters} → ${after.maxClusters}`
        : `${capLine(before.maxClusters)} → ${capLine(after.maxClusters)}`,
  ].filter((part): part is string => part !== null)
  return parts.length ? parts.join(', ') : 'no change'
}
