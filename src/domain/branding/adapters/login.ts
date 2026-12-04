import type { Schemas } from '@/api/api.client'
import { normaliseHex } from '@/domain/auth-pages/adapters/theme'

import type { LoginSettings } from '../types'

export function loginFromTokens(tokens: Schemas.ThemeTokens, mock: LoginSettings): LoginSettings {
  return {
    ...mock,
    theme: {
      ...mock.theme,
      color: normaliseHex(tokens.colors?.primaryButton) ?? mock.theme.color,
      background: normaliseHex(tokens.colors?.pageBackground) ?? mock.theme.background,
    },
  }
}
