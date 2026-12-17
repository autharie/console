import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'
import {
  buildChoices,
  capWarning,
  emptyLocationForm,
  formFromLocation,
  isFull,
  locationChange,
  removeBlocker,
  toLocation,
  toLocations,
  toSetRequest,
  usageShare,
  usageText,
  validateLocation,
  type Location,
} from './location'

const view = (patch: Partial<Schemas.LocationView> = {}): Schemas.LocationView => ({
  provider: 'scaleway',
  region: 'nl-ams',
  open: true,
  max_clusters: 20,
  clusters_in_use: 3,
  ...patch,
})

const location = (patch: Partial<Schemas.LocationView> = {}): Location => toLocation(view(patch))

const providers: Schemas.Provider[] = ['scaleway']

describe('location', () => {
  it('maps the wire view', () => {
    expect(toLocation(view())).toEqual({
      key: 'scaleway/nl-ams',
      provider: 'scaleway',
      region: 'nl-ams',
      open: true,
      maxClusters: 20,
      clustersInUse: 3,
      full: false,
    })
  })

  it('reads an absent or null cap as no cap', () => {
    expect(toLocation(view({ max_clusters: undefined })).maxClusters).toBeNull()
    expect(toLocation(view({ max_clusters: null })).maxClusters).toBeNull()
  })

  it('sorts by provider then region', () => {
    const rows = toLocations([view({ region: 'pl-waw' }), view({ region: 'fr-par' })])
    expect(rows.map((row) => row.key)).toEqual(['scaleway/fr-par', 'scaleway/pl-waw'])
  })

  it('is full once the clusters in use reach the cap', () => {
    expect(isFull(20, 19)).toBe(false)
    expect(isFull(20, 20)).toBe(true)
    expect(isFull(15, 20)).toBe(true)
    expect(isFull(0, 0)).toBe(true)
    expect(isFull(null, 500)).toBe(false)
    expect(location({ max_clusters: 2, clusters_in_use: 2 }).full).toBe(true)
  })

  it('words the usage and its share of the cap', () => {
    expect(usageText(location())).toBe('3 / 20')
    expect(usageText(location({ max_clusters: null, clusters_in_use: 1 }))).toBe(
      '1 cluster, no cap'
    )
    expect(usageShare(location({ max_clusters: 4, clusters_in_use: 1 }))).toBe(0.25)
    expect(usageShare(location({ max_clusters: 2, clusters_in_use: 5 }))).toBe(1)
    expect(usageShare(location({ max_clusters: 0, clusters_in_use: 0 }))).toBe(1)
    expect(usageShare(location({ max_clusters: null }))).toBeNull()
  })

  it('blocks the removal while clusters run there', () => {
    expect(removeBlocker(location({ clusters_in_use: 0 }))).toBeNull()
    expect(removeBlocker(location({ clusters_in_use: 1 }))).toMatch(/^1 cluster still runs here/)
    expect(removeBlocker(location({ clusters_in_use: 2 }))).toMatch(/^2 clusters still run here/)
  })
})

describe('location form', () => {
  const form = { provider: 'scaleway', region: ' nl-ams ', open: false, cap: ' 15 ' }

  it('reads the values and maps them to the request', () => {
    const result = validateLocation(form, providers)
    expect(result).toEqual({
      values: { provider: 'scaleway', region: 'nl-ams', open: false, maxClusters: 15 },
    })
    expect('values' in result && toSetRequest(result.values)).toEqual({
      open: false,
      max_clusters: 15,
    })
  })

  it('reads an empty cap as no cap and sends null', () => {
    const result = validateLocation({ ...form, cap: '  ' }, providers)
    expect('values' in result && toSetRequest(result.values)).toEqual({
      open: false,
      max_clusters: null,
    })
  })

  it('accepts a cap of 0', () => {
    expect(validateLocation({ ...form, cap: '0' }, providers)).toMatchObject({
      values: { maxClusters: 0 },
    })
  })

  it.each(['-1', '1.5', 'abc', '1e2', '1234567890'])('refuses the cap %j', (cap) => {
    expect(validateLocation({ ...form, cap }, providers)).toEqual({
      errors: { cap: 'Enter a whole number, 0 or more, or leave it empty' },
    })
  })

  it('refuses a provider the installation does not serve', () => {
    expect(validateLocation({ ...form, provider: 'ovh' }, providers)).toEqual({
      errors: { provider: 'Choose a provider' },
    })
    expect(validateLocation({ ...form, provider: '' }, providers)).toEqual({
      errors: { provider: 'Choose a provider' },
    })
  })

  it.each(['', '  ', 'nl ams', 'nl/ams', '-nl', 'a'.repeat(64)])(
    'refuses the region %j',
    (region) => {
      const result = validateLocation({ ...form, region }, providers)
      expect('errors' in result && result.errors.region).toBeTruthy()
    }
  )

  it('accepts a region as the provider names it', () => {
    expect(validateLocation({ ...form, region: 'GRA11' }, providers)).toMatchObject({
      values: { region: 'GRA11' },
    })
  })

  it('refuses a location that already exists', () => {
    expect(validateLocation(form, providers, ['scaleway/nl-ams'])).toEqual({
      errors: { region: 'This location already exists. Edit it instead.' },
    })
  })

  it('reports every error at once', () => {
    const result = validateLocation({ provider: '', region: '', open: true, cap: 'x' }, providers)
    expect('errors' in result && Object.keys(result.errors)).toEqual(['provider', 'region', 'cap'])
  })

  it('prefills from a location and starts empty', () => {
    expect(formFromLocation(location())).toEqual({
      provider: 'scaleway',
      region: 'nl-ams',
      open: true,
      cap: '20',
    })
    expect(formFromLocation(location({ max_clusters: null })).cap).toBe('')
    expect(emptyLocationForm('scaleway')).toEqual({
      provider: 'scaleway',
      region: '',
      open: true,
      cap: '',
    })
  })

  it('warns when the cap is below the clusters in use', () => {
    expect(capWarning('2', 3)).toMatch(/^3 clusters already run here, more than this cap/)
    expect(capWarning('3', 3)).toBeNull()
    expect(capWarning('', 3)).toBeNull()
    expect(capWarning('abc', 3)).toBeNull()
  })
})

describe('build choices', () => {
  it('lists the open locations and disables the full ones', () => {
    const rows = toLocations([
      view({ region: 'fr-par', max_clusters: null }),
      view({ region: 'nl-ams', max_clusters: 2, clusters_in_use: 2 }),
      view({ region: 'pl-waw', open: false }),
    ])
    expect(buildChoices(rows)).toEqual([
      { key: 'scaleway/fr-par', region: 'fr-par', label: 'scaleway/fr-par', disabled: false },
      {
        key: 'scaleway/nl-ams',
        region: 'nl-ams',
        label: 'scaleway/nl-ams · Full (2/2)',
        disabled: true,
      },
    ])
  })
})

describe('location change', () => {
  const state = (open: boolean, max_clusters: number | null) => ({ open, max_clusters })

  it('words a new location', () => {
    expect(locationChange({ before: null, after: state(true, null) })).toBe('added: open, no cap')
  })

  it('words a removed location', () => {
    expect(locationChange({ before: state(false, 20), after: null })).toBe('was closed, cap 20')
  })

  it('words what changed', () => {
    expect(locationChange({ before: state(true, 20), after: state(true, 15) })).toBe('cap 20 → 15')
    expect(locationChange({ before: state(true, null), after: state(false, 15) })).toBe(
      'open → closed, no cap → cap 15'
    )
    expect(locationChange({ before: state(true, 5), after: state(true, 5) })).toBe('no change')
  })

  it('gives up on a shape it does not know', () => {
    expect(locationChange({ before: 'a', after: 'b' })).toBeNull()
    expect(locationChange(null)).toBeNull()
  })
})
