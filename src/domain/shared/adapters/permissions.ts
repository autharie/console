const ADMINISTRATOR = 1n << 63n

export const toPermissionMask = (value: number): bigint =>
  BigInt.asUintN(64, BigInt(Math.trunc(value)))

export const hasPermission = (mask: bigint, bit: bigint) =>
  (mask & ADMINISTRATOR) !== 0n || (mask & bit) !== 0n
