import { describe, expect, it } from 'vitest'

import { toRegions } from './region'

describe('toRegions', () => {
  it('labels the Scaleway regions and keeps the key as the placement', () => {
    expect(toRegions(['pl-waw', 'fr-par'])).toEqual([
      { key: 'fr-par', city: 'Paris', country: 'France', dataPlane: 'fr-par' },
      { key: 'pl-waw', city: 'Warsaw', country: 'Poland', dataPlane: 'pl-waw' },
    ])
  })

  it('keeps an unknown region under its own key without duplicates', () => {
    expect(toRegions(['local', 'local'])).toEqual([
      { key: 'local', city: 'local', country: 'this installation', dataPlane: 'local' },
    ])
  })

  it('returns nothing when no region is served', () => {
    expect(toRegions([])).toEqual([])
  })
})
