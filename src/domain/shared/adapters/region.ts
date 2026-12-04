import { REGIONS } from '../data/regions'
import type { Region } from '../types'

export const toRegion = (key: string): Region => {
  const known = REGIONS.find((r) => r.key === key)
  return known
    ? { ...known, dataPlane: key }
    : { key, city: key, country: 'this installation', dataPlane: key }
}

export const toRegions = (keys: ReadonlyArray<string>): Region[] =>
  [...new Set(keys)].sort().map(toRegion)
