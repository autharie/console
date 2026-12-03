const ADMINISTRATOR = 1n << 63n

export type RawMask = number | string

export const toPermissionMask = (value: RawMask): bigint =>
  BigInt.asUintN(64, typeof value === 'string' ? BigInt(value) : BigInt(Math.trunc(value)))

export const hasPermission = (mask: bigint, bit: bigint) =>
  (mask & ADMINISTRATOR) !== 0n || (mask & bit) !== 0n

export const parseMaskedJson = <T>(text: string): T =>
  JSON.parse(text.replace(/("permissions"\s*:\s*)(-?\d{16,})/g, '$1"$2"')) as T

export const toRequestMask = (mask: bigint): number => {
  if (mask > BigInt(Number.MAX_SAFE_INTEGER) || mask < 0n)
    throw new Error('This permission set cannot be sent from the console')
  return Number(mask)
}
