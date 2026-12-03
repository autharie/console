export const colourOr = (value: string | undefined, fallback: string): string =>
  value !== undefined && /^#[0-9a-f]{3,8}$/i.test(value) ? value : fallback

export const clampNumber = (
  value: number | undefined,
  fallback: number,
  min: number,
  max: number
): number => {
  const n = Number(value)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

export const textAlignOf = (value: string | undefined): 'left' | 'center' | 'right' =>
  value === 'center' || value === 'right' ? value : 'left'

export const isImageSource = (value: string | undefined): boolean =>
  /^(https?:\/\/|data:image\/)/i.test(value ?? '')
