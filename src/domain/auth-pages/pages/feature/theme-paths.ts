import { realmPath, withSearch, type Target } from '@/lib/nav'
import { asOneOf, dropUndefined } from '@/lib/search'

import { THEME_TABS, type ThemeTab } from '../../model/themes'
import type { PageTypeId } from '../../types'

export type ThemeSearch = { tab?: ThemeTab }

type Ids = { orgId: string; deploymentId: string; realmId: string }

export const parseThemeSearch = (raw: Record<string, unknown>): ThemeSearch =>
  dropUndefined({ tab: asOneOf(raw.tab, THEME_TABS, 'pages') })

export const themesPath = (ids: Ids): Target =>
  realmPath(ids.orgId, ids.deploymentId, ids.realmId, 'branding/themes')

const themeTail = (themeId: string) => `branding/themes/${encodeURIComponent(themeId)}`

export function themePath(ids: Ids, themeId: string, tab: ThemeTab = 'pages'): Target {
  const target = realmPath(ids.orgId, ids.deploymentId, ids.realmId, themeTail(themeId))
  return tab === 'pages' ? target : withSearch(target, { tab })
}

export const pageEditPath = (ids: Ids, themeId: string, pageType: PageTypeId): Target =>
  realmPath(
    ids.orgId,
    ids.deploymentId,
    ids.realmId,
    `${themeTail(themeId)}/pages/${pageType}/edit`
  )
