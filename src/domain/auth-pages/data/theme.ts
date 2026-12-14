import type { AuthTheme, FontKey, Palette, ThemeMode } from '../types'

export const DEFAULT_THEME: AuthTheme = {
  c: '#5B3CE6',
  bg: '#F4F2F5',
  card: '#FFFFFF',
  text: '#221F27',
  radius: 12,
  font: 'roboto',
  mode: 'light',
  dark: null,
}

export const MODE_SURFACES: Record<ThemeMode, Omit<Palette, 'c'>> = {
  light: { bg: '#F4F2F5', card: '#FFFFFF', text: '#221F27' },
  dark: { bg: '#0F0E15', card: '#1A1820', text: '#F4F2F7' },
}

export const FONTS: ReadonlyArray<{ key: FontKey; css: string; label: string }> = [
  { key: 'roboto', css: 'Roboto, Helvetica, Arial, sans-serif', label: 'Sans (Roboto)' },
  { key: 'arial', css: 'Arial, Helvetica, sans-serif', label: 'Arial' },
  { key: 'georgia', css: "Georgia, 'Times New Roman', serif", label: 'Serif (Georgia)' },
  { key: 'mono', css: "'Courier New', monospace", label: 'Mono' },
]

export const isFontKey = (value: string): value is FontKey => FONTS.some((f) => f.key === value)

export const fontCss = (key: string): string => (FONTS.find((f) => f.key === key) ?? FONTS[0]).css

export const PRIMARY_SWATCHES = ['#5B3CE6', '#0E7C66', '#1D4ED8', '#C2410C', '#111827']

export const BACKGROUND_SWATCHES: Record<ThemeMode, ReadonlyArray<string>> = {
  light: ['#F4F2F5', '#FFFFFF', '#EEF6F3', '#EEF2FF'],
  dark: ['#0F0E15', '#14121C', '#0B1220', '#111827'],
}

export const SURFACE_SWATCHES: Record<ThemeMode, ReadonlyArray<string>> = {
  light: ['#FFFFFF', '#F4F2F5', '#221F27'],
  dark: ['#1A1820', '#0F0E15', '#F4F2F7'],
}

export const RADIUS_OPTIONS: ReadonlyArray<readonly [number, string]> = [
  [0, 'None'],
  [6, 'Small'],
  [12, 'Medium'],
  [20, 'Large'],
]

export const BLOCK_COLOURS = [
  '#5B3CE6',
  '#0E7C66',
  '#1D4ED8',
  '#C2410C',
  '#111827',
  '#FFFFFF',
  '#F4F2F5',
  '#221F27',
  '#8E8C9A',
]

export const PROVIDERS: ReadonlyArray<readonly [name: string, abbreviation: string]> = [
  ['Google', 'G'],
  ['GitHub', 'GH'],
  ['Microsoft', 'M'],
  ['Apple', 'A'],
]

export const providerAbbreviation = (name: string): string =>
  PROVIDERS.find((p) => p[0] === name)?.[1] ?? '?'

export const PUBLISH_HOST = 'auth.acme-sante.fr'
export const PREVIEW_URL = 'auth.acme-sante.fr/realms/customers'
