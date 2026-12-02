export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

export const ago = (ms: number) => new Date(Date.now() - ms).toISOString()

/**
 * A stable hex string out of a seed, for the identifiers and secrets a real
 * platform would draw at random. The same seed gives the same text on every
 * load, which keeps screenshots and demos repeatable.
 */
export function hexOf(seed: string, length: number): string {
  let state = 0x811c9dc5
  for (const char of seed) {
    state = Math.imul(state ^ char.charCodeAt(0), 0x01000193)
  }

  let out = ''
  while (out.length < length) {
    state = Math.imul(state ^ (state >>> 15), 0x2c1b3c6d)
    state = Math.imul(state ^ (state >>> 12), 0x297a2d39)
    state ^= state >>> 15
    out += (state >>> 0).toString(16).padStart(8, '0')
  }

  return out.slice(0, length)
}
