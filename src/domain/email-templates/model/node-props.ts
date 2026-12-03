import type { Align, DividerStyle, PropValue, VerticalAlign } from '../types'

const HEX = /^#[0-9a-f]{3,8}$/i

export const readColour = (value: PropValue | undefined, fallback: string) =>
  typeof value === 'string' && HEX.test(value) ? value : fallback

export function readNumber(
  value: PropValue | undefined,
  fallback: number,
  min: number,
  max: number
) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

export const readAlign = (value: PropValue | undefined): Align =>
  value === 'center' || value === 'right' ? value : 'left'

export const readVerticalAlign = (value: PropValue | undefined): VerticalAlign =>
  value === 'middle' || value === 'bottom' ? value : 'top'

export const readDividerStyle = (value: PropValue | undefined): DividerStyle =>
  value === 'dashed' || value === 'dotted' ? value : 'solid'

export const readText = (value: PropValue | undefined) => (value === undefined ? '' : String(value))
