import { describe, expect, it } from 'vitest'

import { targetHref } from '@/lib/nav'

import { CONSOLE_PAGES, resolveConsolePage, type PageIds } from './console-page'

const inOrg: PageIds = { orgId: 'org-1', deploymentId: '', realmId: '' }
const inDeployment: PageIds = { orgId: 'org-1', deploymentId: 'dep-1', realmId: '' }
const inRealm: PageIds = { orgId: 'org-1', deploymentId: 'dep-1', realmId: 'realm-1' }

const href = (slug: string, here: PageIds) => {
  const target = resolveConsolePage(slug, here)
  return target ? targetHref(target) : null
}

describe('resolveConsolePage', () => {
  it('spec-ann2-22 resolves an organisation page with the current organisation', () => {
    expect(href('organisation.deployments', inOrg)).toBe('/o/org-1/deployments')
    expect(href('organisation.settings.billing', inRealm)).toBe('/o/org-1/settings/billing')
    expect(href('organisation.settings', inOrg)).toBe('/o/org-1/settings')
  })

  it('resolves a deployment page and an identity page from inside them', () => {
    expect(href('deployment.backups', inDeployment)).toBe('/o/org-1/deployments/dep-1/backups')
    expect(href('deployment.observability.logs', inRealm)).toBe(
      '/o/org-1/deployments/dep-1/observability/logs'
    )
    expect(href('identity.agents', inRealm)).toBe(
      '/o/org-1/deployments/dep-1/realms/realm-1/agents'
    )
    expect(href('identity.branding.themes', inRealm)).toBe(
      '/o/org-1/deployments/dep-1/realms/realm-1/branding/themes'
    )
  })

  it('spec-ann2-22 sends a page that needs a deployment or a realm to the deployments list', () => {
    expect(href('deployment.backups', inOrg)).toBe('/o/org-1/deployments')
    expect(href('identity.agents', inOrg)).toBe('/o/org-1/deployments')
    expect(href('identity.agents', inDeployment)).toBe('/o/org-1/deployments')
  })

  it('spec-ann2-22 knows no page for a slug outside the registry', () => {
    for (const slug of [
      'deployment.nothing',
      'platform.announcements',
      'organisation',
      'organisation.settings.nothing',
      'organisation.deployments.new',
      'deployment.backups.extra.more',
      'identity.agents.extra',
      '',
    ]) {
      expect(resolveConsolePage(slug, inRealm), slug).toBeNull()
    }
  })

  it('knows no page for a reader who is in no organisation', () => {
    expect(resolveConsolePage('organisation.deployments', { ...inOrg, orgId: '' })).toBeNull()
  })
})

describe('CONSOLE_PAGES', () => {
  const inside = { orgId: 'org-1', deploymentId: 'dep-1', realmId: 'realm-1' }

  it('lists only slugs the console resolves and the control plane accepts', () => {
    expect(CONSOLE_PAGES.length).toBeGreaterThan(20)
    for (const page of CONSOLE_PAGES) {
      expect(resolveConsolePage(page.slug, inside), page.slug).not.toBeNull()
      expect(page.slug).toMatch(/^[a-z]+(\.[a-z-]+){1,3}$/)
      expect(page.slug.length).toBeLessThanOrEqual(60)
    }
  })

  it('names a page by its tab and its sub-page', () => {
    expect(CONSOLE_PAGES).toContainEqual({
      slug: 'organisation.settings.billing',
      space: 'Organisation',
      label: 'Settings · Plan & invoices',
    })
    expect(CONSOLE_PAGES).toContainEqual({
      slug: 'deployment.backups',
      space: 'Deployment',
      label: 'Backups',
    })
  })
})
