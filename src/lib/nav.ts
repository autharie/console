import { useMemo } from 'react'
import { useRouterState } from '@tanstack/react-router'

export type Level = 'o' | 'd' | 'i' | 'p'

export type TabDef = readonly [key: string, label: string]
export type SubGroup = readonly [label: string, items: ReadonlyArray<TabDef>]

export const TABS: Record<Level, ReadonlyArray<TabDef>> = {
  o: [
    ['overview', 'Overview'],
    ['deployments', 'Deployments'],
    ['audit', 'Audit logs'],
    ['support', 'Support'],
    ['settings', 'Settings'],
  ],
  d: [
    ['overview', 'Overview'],
    ['observability', 'Observability'],
    ['backups', 'Backups'],
    ['security', 'Security'],
    ['settings', 'Settings'],
  ],
  i: [
    ['overview', 'Overview'],
    ['applications', 'Applications'],
    ['users', 'Users'],
    ['organisations', 'Organisations'],
    ['roles', 'Roles'],
    ['branding', 'Branding'],
    ['agents', 'Agents'],
    ['webhooks', 'Webhooks'],
  ],
  p: [
    ['overview', 'Overview'],
    ['billing', 'Billing'],
    ['deployments', 'Deployments'],
    ['organisations', 'Organisations'],
    ['support', 'Support'],
    ['dataplanes', 'Data planes'],
    ['locations', 'Locations'],
    ['upgrades', 'Upgrades'],
    ['releases', 'Releases'],
    ['offers', 'Offers'],
    ['announcements', 'Announcements'],
    ['features', 'Features'],
    ['trail', 'Trail'],
  ],
}

export const SUB: Record<string, ReadonlyArray<SubGroup>> = {
  'o-settings': [
    [
      'Organisation',
      [
        ['general', 'General'],
        ['members', 'Members'],
        ['roles', 'Roles'],
      ],
    ],
    [
      'Billing',
      [
        ['billing', 'Plan & invoices'],
        ['usage', 'Usage'],
      ],
    ],
    [
      'Integrations',
      [
        ['cloud', 'Cloud accounts'],
        ['tokens', 'API tokens'],
      ],
    ],
    ['', [['danger', 'Danger zone']]],
  ],
  'd-settings': [
    [
      'Deployment',
      [
        ['general', 'General'],
        ['resources', 'Resources'],
        ['version', 'Version & upgrades'],
      ],
    ],
    ['', [['danger', 'Danger zone']]],
  ],
  'd-observability': [
    [
      'Signals',
      [
        ['logs', 'Logs'],
        ['traces', 'Traces'],
        ['usage', 'Usage'],
      ],
    ],
  ],
  'i-agents': [
    [
      '',
      [
        ['clients', 'Agents'],
        ['servers', 'Tool servers'],
      ],
    ],
    [
      'Access control',
      [
        ['policies', 'Policies'],
        ['activity', 'Activity'],
      ],
    ],
    ['', [['settings', 'Settings']]],
  ],
  'i-branding': [
    ['Login', [['domains', 'Custom domains']]],
    ['Authentication', [['themes', 'Themes']]],
    [
      'Messages',
      [
        ['email', 'Email provider'],
        ['templates', 'Email templates'],
        ['phone', 'Phone provider'],
      ],
    ],
  ],
}

export type Ids = { orgId: string; deploymentId?: string; realmId?: string }

export type Target = {
  to: string
  params: Record<string, string>
  search?: Record<string, string>
}

export type Screen = 'page' | 'funnel' | 'builder' | 'supportNew'

export type SpaceRoute = {
  lv: Level
  orgId: string
  deploymentId: string
  realmId: string
  p: string
  sub: string
  sk: string
  rest: string[]
  screen: Screen
}

export type AppRoute = SpaceRoute | { lv: 'signin' }

export const isSpaceRoute = (r: AppRoute): r is SpaceRoute => r.lv !== 'signin'

export const orgPath = (orgId: string, tail = 'overview'): Target => ({
  to: `/o/$orgId/${tail}`,
  params: { orgId },
})

export const deploymentPath = (orgId: string, deploymentId: string, tail = 'overview'): Target => ({
  to: `/o/$orgId/deployments/$deploymentId/${tail}`,
  params: { orgId, deploymentId },
})

/**
 * A deployment that is still provisioning has no realm yet, and a path with an empty
 * realm collapses into one that matches nothing. Its identity space is a page of its
 * own, which says so, and sends the visitor on once a realm exists.
 */
export const identityPendingPath = (orgId: string, deploymentId: string): Target => ({
  to: '/o/$orgId/deployments/$deploymentId/identity',
  params: { orgId, deploymentId },
})

export const realmPath = (
  orgId: string,
  deploymentId: string,
  realmId: string,
  tail = 'overview'
): Target =>
  realmId
    ? {
        to: `/o/$orgId/deployments/$deploymentId/realms/$realmId/${tail}`,
        params: { orgId, deploymentId, realmId },
      }
    : identityPendingPath(orgId, deploymentId)

export const applicationsPath = (orgId: string, deploymentId: string, realmId: string): Target =>
  realmPath(orgId, deploymentId, realmId, 'applications')

export const applicationPath = (
  orgId: string,
  deploymentId: string,
  realmId: string,
  applicationId: string,
  tab?: string
): Target => {
  const target = realmPath(
    orgId,
    deploymentId,
    realmId,
    `applications/${encodeURIComponent(applicationId)}`
  )
  return tab && tab !== 'overview' ? { ...target, search: { tab } } : target
}

export const applicationNewPath = (orgId: string, deploymentId: string, realmId: string): Target =>
  realmPath(orgId, deploymentId, realmId, 'applications/new')

export const platformPath = (tail = 'overview'): Target => ({
  to: `/platform/${tail}`,
  params: {},
})

export function spacePath(lv: Level, ids: Ids, tail = 'overview'): Target {
  if (lv === 'p') return platformPath(tail)
  if (lv === 'o' || !ids.deploymentId) return orgPath(ids.orgId, tail)
  if (lv === 'i' && !ids.realmId) return identityPendingPath(ids.orgId, ids.deploymentId)
  if (lv === 'd' || !ids.realmId) return deploymentPath(ids.orgId, ids.deploymentId, tail)
  return realmPath(ids.orgId, ids.deploymentId, ids.realmId, tail)
}

export function withSearch(target: Target, search: Record<string, string>): Target {
  return { ...target, search }
}

export function targetHref(target: Target): string {
  const path = target.to.replace(/\$(\w+)/g, (_, key: string) =>
    encodeURIComponent(target.params[key] ?? '')
  )
  const query = target.search ? new URLSearchParams(target.search).toString() : ''
  return query ? `${path}?${query}` : path
}

const isBuilderPath = (rest: ReadonlyArray<string>): boolean =>
  (rest[0] === 'templates' && rest[2] === 'edit') ||
  (rest[0] === 'themes' && rest[2] === 'pages' && rest[4] === 'edit') ||
  (rest[0] === 'themes' && rest[1] === 'default' && rest[2] === 'pages' && rest[3] !== undefined)

export function parsePath(pathname: string): AppRoute {
  const segs = pathname.split('/').filter(Boolean)
  const first = segs[0]
  let lv: Level
  let orgId = ''
  let deploymentId = ''
  let realmId = ''
  let i: number
  if (first === 'platform') {
    lv = 'p'
    i = 1
  } else if (first === 'o') {
    lv = 'o'
    orgId = segs[1] ?? ''
    i = 2
    if (segs[2] === 'deployments' && segs[3] && segs[3] !== 'new') {
      lv = 'd'
      deploymentId = segs[3]
      i = 4
      if (segs[4] === 'realms' && segs[5]) {
        lv = 'i'
        realmId = segs[5]
        i = 6
      } else if (segs[4] === 'identity') {
        lv = 'i'
        i = 5
      }
    }
  } else {
    return first === 'signin' ? { lv: 'signin' } : parsePath('/o')
  }
  const tab = segs[i]
  const p = TABS[lv].some((t) => t[0] === tab) ? (tab as string) : 'overview'
  const rest = tab === p ? segs.slice(i + 1) : []
  const sk = `${lv}-${p}`
  const groups = SUB[sk]
  let sub = rest[0] ?? ''
  if (groups && !groups.some((g) => g[1].some((x) => x[0] === sub))) {
    sub = groups[0]?.[1][0]?.[0] ?? ''
  }
  let screen: Screen = 'page'
  if (lv === 'o' && p === 'deployments' && rest[0] === 'new') screen = 'funnel'
  else if (lv === 'o' && p === 'support' && rest[0] === 'new') screen = 'supportNew'
  else if (lv === 'i' && p === 'branding' && isBuilderPath(rest)) screen = 'builder'
  return { lv, orgId, deploymentId, realmId, p, sub, sk, rest, screen }
}

type NavigatorBinding = {
  navigate: (target: Target, replace: boolean) => void
  pathname: () => string
}

let binding: NavigatorBinding | null = null

export function bindNavigator(next: NavigatorBinding) {
  binding = next
}

export function go(target: Target, options: { replace?: boolean } = {}) {
  binding?.navigate(target, options.replace ?? false)
}

export const currentRoute = (): AppRoute => parsePath(binding?.pathname() ?? '/')

export function useRoute(): AppRoute {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  return useMemo(() => parsePath(pathname), [pathname])
}
