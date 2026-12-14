export const DARK_PALETTE_MIN_VERSION = '0.12.0'

const PARTS = 3

function parts(version: string): number[] | null {
  const match = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(version.trim())
  if (!match) return null
  return Array.from({ length: PARTS }, (_, index) => Number(match[index + 1] ?? 0))
}

export function isOlderVersion(version: string | null | undefined, minimum: string): boolean {
  const found = version ? parts(version) : null
  const wanted = parts(minimum)
  if (!found || !wanted) return false
  for (let index = 0; index < PARTS; index += 1) {
    if (found[index] !== wanted[index]) return found[index] < wanted[index]
  }
  return false
}
