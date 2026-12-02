export const SECOND = 1_000
export const MINUTE = 60 * SECOND
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

export type Random = () => number

/** mulberry32: a small generator that gives the same sequence for the same seed. */
export function seeded(seed: number): Random {
  let state = seed >>> 0

  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = state
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

export function pick<T>(random: Random, items: readonly T[]): T {
  return items[Math.floor(random() * items.length)]
}

export function between(random: Random, low: number, high: number): number {
  return low + random() * (high - low)
}

export function whole(random: Random, low: number, high: number): number {
  return Math.floor(between(random, low, high + 1))
}

export function weighted<T>(random: Random, entries: readonly (readonly [T, number])[]): T {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0)
  let threshold = random() * total

  for (const [item, weight] of entries) {
    threshold -= weight
    if (threshold < 0) return item
  }

  return entries[entries.length - 1][0]
}

export function hex(random: Random, length: number): string {
  let out = ''
  while (out.length < length) out += Math.floor(random() * 16).toString(16)
  return out
}

/** A short stable hash, for fingerprints that must not change between loads. */
export function fingerprintOf(text: string): string {
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return (
    hash.toString(16).padStart(8, '0') +
    ((hash ^ 0x5bd1e995) >>> 0).toString(16).padStart(8, '0').slice(-8)
  )
}

export const isoAgo = (now: number, ms: number) => new Date(now - ms).toISOString()
