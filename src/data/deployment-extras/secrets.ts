/** A secret that looks generated and is not: the same input gives the same output on every load. */
export function fakeSecret(prefix: string, seed: string): string {
  let hash = 2166136261
  for (const char of seed) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0
  }
  const part = (salt: number) =>
    (Math.imul(hash ^ salt, 2654435761) >>> 0).toString(16).padStart(8, '0')

  return `${prefix}${part(1)}${part(2)}${part(3)}${part(4)}`
}
