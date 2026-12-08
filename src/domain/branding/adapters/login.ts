import type { Schemas } from '@/api/api.client'
import { normaliseHex } from '@/domain/auth-pages/adapters/theme'

import type { LoginTheme } from '../types'

export function loginFromTokens(tokens: Schemas.ThemeTokens, fallback: LoginTheme): LoginTheme {
  return {
    color: normaliseHex(tokens.colors?.primaryButton) ?? fallback.color,
    background: normaliseHex(tokens.colors?.pageBackground) ?? fallback.background,
  }
}
