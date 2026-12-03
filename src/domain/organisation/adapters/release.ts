import type { Schemas } from '@/api/api.client'

const parts = (version: string) => version.split(/[.+-]/).map((p) => Number.parseInt(p, 10) || 0)

export const compareVersions = (a: string, b: string) => {
  const left = parts(a)
  const right = parts(b)
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0)
    if (diff) return diff
  }
  return 0
}

export const latestVersion = (releases: ReadonlyArray<Schemas.Release>): string | null =>
  releases
    .filter((r) => r.status === 'available')
    .map((r) => r.id.version)
    .sort(compareVersions)
    .at(-1) ?? null

export const isBehind = (version: string, latest: string | null) =>
  latest !== null && version !== '—' && compareVersions(version, latest) < 0
