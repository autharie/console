import { describe, expect, it } from 'vitest'

import { DEFAULT_LOGIN_THEME } from '../data/login'
import { loginFromTokens } from './login'

describe('login adapter', () => {
  it('reads colour and background from tokens', () => {
    const next = loginFromTokens(
      { colors: { primaryButton: '#1d4ed8', pageBackground: '#ffffff' } },
      DEFAULT_LOGIN_THEME
    )
    expect(next).toEqual({ color: '#1D4ED8', background: '#FFFFFF' })
  })

  it('keeps fallback colours when tokens are empty', () => {
    expect(loginFromTokens({}, DEFAULT_LOGIN_THEME)).toEqual(DEFAULT_LOGIN_THEME)
  })
})
