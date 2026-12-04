import { describe, expect, it } from 'vitest'

import { INITIAL_LOGIN } from '../data/login'
import { loginFromTokens } from './login'

describe('login adapter', () => {
  it('overrides colour and background, keeps mock fields', () => {
    const next = loginFromTokens(
      { colors: { primaryButton: '#1d4ed8', pageBackground: '#ffffff' } },
      INITIAL_LOGIN
    )
    expect(next.theme).toEqual({ ...INITIAL_LOGIN.theme, color: '#1D4ED8', background: '#FFFFFF' })
    expect(next.methods).toEqual(INITIAL_LOGIN.methods)
    expect(next.logo).toBe(INITIAL_LOGIN.logo)
  })

  it('keeps mock colours when tokens are empty', () => {
    expect(loginFromTokens({}, INITIAL_LOGIN)).toEqual(INITIAL_LOGIN)
  })
})
