import { describe, expect, it } from 'vitest'

import { targetHref } from '@/lib/nav'

import {
  DEFAULT_THEME_ID,
  defaultPagePath,
  defaultThemePath,
  isRealThemeId,
  pageEditPath,
  parseThemeSearch,
  themePath,
  themesPath,
} from './theme-paths'

const ids = { orgId: 'o', deploymentId: 'd', realmId: 'r' }
const base = '/o/o/deployments/d/realms/r/branding'

describe('theme paths', () => {
  it('opens the list, a theme on a tab, and the editor of one of its pages', () => {
    expect(targetHref(themesPath(ids))).toBe(`${base}/themes`)
    expect(targetHref(themePath(ids, 'noel'))).toBe(`${base}/themes/noel`)
    expect(targetHref(themePath(ids, 'noel', 'pages'))).toBe(`${base}/themes/noel`)
    expect(targetHref(themePath(ids, 'noel', 'appearance'))).toBe(
      `${base}/themes/noel?tab=appearance`
    )
    expect(targetHref(pageEditPath(ids, 'noel', 'forgot_password'))).toBe(
      `${base}/themes/noel/pages/forgot_password/edit`
    )
  })

  it('reads the tab, pages by default', () => {
    expect(parseThemeSearch({ tab: 'appearance' })).toEqual({ tab: 'appearance' })
    expect(parseThemeSearch({ tab: 'pages' })).toEqual({})
    expect(parseThemeSearch({ tab: 'nope' })).toEqual({})
    expect(parseThemeSearch({})).toEqual({})
  })

  it('opens the default theme and the preview of one of its pages', () => {
    expect(DEFAULT_THEME_ID).toBe('default')
    expect(targetHref(defaultThemePath(ids))).toBe(`${base}/themes/default`)
    expect(targetHref(defaultPagePath(ids, 'login'))).toBe(`${base}/themes/default/pages/login`)
    expect(targetHref(defaultPagePath(ids, 'login', 'mobile'))).toBe(
      `${base}/themes/default/pages/login?dev=mobile`
    )
    expect(targetHref(defaultPagePath(ids, 'login', 'desktop'))).toBe(
      `${base}/themes/default/pages/login`
    )
  })

  it('tells a real theme id from the reserved default', () => {
    expect(isRealThemeId('default')).toBe(false)
    expect(isRealThemeId('')).toBe(false)
    expect(isRealThemeId('0b6f7a52-1c3e-4d57-9a41-2f7d5b8e9c10')).toBe(true)
  })
})
