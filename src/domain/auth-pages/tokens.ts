export type ThemeShadow = 'none' | 'small' | 'large'
export type ThemeBorders = Partial<{
  buttonBorderWeight: number | null
  buttonRadius: number | null
  inputBorderWeight: number | null
  inputRadius: number | null
  magicLinkButtonBorderWeight: number | null
  passkeyButtonBorderWeight: number | null
  socialButtonBorderWeight: number | null
  widgetBorderWeight: number | null
  widgetRadius: number | null
  widgetShadow: null | ThemeShadow
}>
export type HexColour = string
export type ThemeColors = Partial<{
  bodyText: null | HexColour
  error: null | HexColour
  links: null | HexColour
  magicLinkButtonBackground: null | HexColour
  magicLinkButtonBorder: null | HexColour
  magicLinkButtonLabel: null | HexColour
  pageBackground: null | HexColour
  passkeyButtonBackground: null | HexColour
  passkeyButtonBorder: null | HexColour
  passkeyButtonLabel: null | HexColour
  primaryButton: null | HexColour
  primaryButtonLabel: null | HexColour
  secondaryButton: null | HexColour
  secondaryButtonLabel: null | HexColour
  socialButtonBackground: null | HexColour
  socialButtonBorder: null | HexColour
  socialButtonLabel: null | HexColour
  widgetBackground: null | HexColour
}>
export type ThemeFontStyle = { sizePct: number; weight: number }
export type ThemeLinkStyle = 'normal' | 'underline'
export type ThemeLinkFont = { sizePct: number; style: ThemeLinkStyle; weight: number }
export type ThemeFonts = Partial<{
  baseSize: number | null
  body: null | ThemeFontStyle
  buttons: null | ThemeFontStyle
  inputLabels: null | ThemeFontStyle
  links: null | ThemeLinkFont
  subtitle: null | ThemeFontStyle
  title: null | ThemeFontStyle
  url: string | null
}>
export type ThemeSpacing = Partial<{
  fieldGap: number | null
  sectionGap: number | null
  widgetPadding: number | null
}>
export type ThemeTokens = Partial<{
  borders: null | ThemeBorders
  colors: null | ThemeColors
  darkColors: null | ThemeColors
  fonts: null | ThemeFonts
  spacing: null | ThemeSpacing
}>
