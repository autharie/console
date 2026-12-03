const BASE32 = 'abcdefghijklmnopqrstuvwxyz234567'
const REF_LENGTH = 8
const HEX_PER_REF = 10

const compact = (uuid: string) => uuid.replace(/-/g, '').toLowerCase()

function toBase32(hex: string): string {
  let value = BigInt(`0x${hex}`)
  let out = ''
  for (let i = 0; i < REF_LENGTH; i += 1) {
    out = BASE32[Number(value % 32n)] + out
    value /= 32n
  }
  return out
}

export const refOf = (prefix: string, uuid: string) =>
  `${prefix}_${toBase32(compact(uuid).padEnd(HEX_PER_REF, '0').slice(0, HEX_PER_REF))}`

export const orgRef = (id: string) => refOf('org', id)

const SEEDS = [0x811c9dc5, 0x01000193, 0x9e3779b1, 0x85ebca6b] as const

function hash32(input: string, seed: number): number {
  let h = seed >>> 0
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b) >>> 0
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35) >>> 0
  h ^= h >>> 16
  return h >>> 0
}

const hex8 = (n: number) => n.toString(16).padStart(8, '0')

export function scopedId(deploymentId: string, name: string): string {
  const input = `${deploymentId.toLowerCase()}\u0000${name}`
  const [a, b, c, d] = SEEDS.map((seed) => hex8(hash32(input, seed)))
  const variant = ((parseInt(c.slice(0, 1), 16) & 0x3) | 0x8).toString(16)
  return `${a}-${b.slice(0, 4)}-4${b.slice(5, 8)}-${variant}${c.slice(1, 4)}-${c.slice(4)}${d}`
}
