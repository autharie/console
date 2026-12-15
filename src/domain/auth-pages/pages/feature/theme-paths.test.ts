import { describe, expect, it } from 'vitest'

import { targetHref } from '@/lib/nav'

import { pageEditPath, parseThemeSearch, themePath, themesPath } from './theme-paths'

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
})
