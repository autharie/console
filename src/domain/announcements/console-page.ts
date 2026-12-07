import { SUB, TABS, deploymentPath, orgPath, realmPath, type Level, type Target } from '@/lib/nav'

export type PageIds = { orgId: string; deploymentId: string; realmId: string }

const SPACES: Record<string, Level> = { organisation: 'o', deployment: 'd', identity: 'i' }

const SPACE_LABEL: Record<string, string> = {
  organisation: 'Organisation',
  deployment: 'Deployment',
  identity: 'Identity',
}

export type ConsolePageOption = { slug: string; space: string; label: string }

/** Every page a button can lead to, in the order of the navigation. */
export const CONSOLE_PAGES: ReadonlyArray<ConsolePageOption> = Object.entries(SPACES).flatMap(
  ([key, level]) => {
    const space = SPACE_LABEL[key] ?? key
    return TABS[level].flatMap(([tab, tabLabel]) => {
      const groups = SUB[`${level}-${tab}`]
      if (!groups) return [{ slug: `${key}.${tab}`, space, label: tabLabel }]
      return groups.flatMap(([, items]) =>
        items.map(([sub, subLabel]) => ({
          slug: `${key}.${tab}.${sub}`,
          space,
          label: `${tabLabel} · ${subLabel}`,
        }))
      )
    })
  }
)

function tailOf(level: Level, tab: string, sub: string | undefined): string | null {
  if (!TABS[level].some(([key]) => key === tab)) return null
  const groups = SUB[`${level}-${tab}`]
  if (!groups) return sub === undefined ? tab : null
  if (sub === undefined) return tab
  return groups.some(([, items]) => items.some(([key]) => key === sub)) ? `${tab}/${sub}` : null
}

/**
 * Where a page slug of an announcement leads from the page the reader is on.
 * `null` is a slug this console does not know: its button is not shown.
 */
export function resolveConsolePage(slug: string, here: PageIds): Target | null {
  const [space, tab, sub, ...extra] = slug.split('.')
  const level = space ? SPACES[space] : undefined
  if (!level || !tab || extra.length > 0 || !here.orgId) return null

  const tail = tailOf(level, tab, sub)
  if (tail === null) return null

  if (level === 'o') return orgPath(here.orgId, tail)
  if (!here.deploymentId) return orgPath(here.orgId, 'deployments')
  if (level === 'd') return deploymentPath(here.orgId, here.deploymentId, tail)
  if (!here.realmId) return orgPath(here.orgId, 'deployments')
  return realmPath(here.orgId, here.deploymentId, here.realmId, tail)
}
