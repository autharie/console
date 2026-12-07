import { describe, expect, it } from 'vitest'

import { identityPendingPath, parsePath, realmPath, spacePath, targetHref } from './nav'

describe('the identity space of a deployment without a realm', () => {
  it('has a path of its own instead of one with an empty realm', () => {
    const target = realmPath('org-1', 'dep-1', '')

    expect(targetHref(target)).toBe('/o/org-1/deployments/dep-1/identity')
    expect(target).toEqual(identityPendingPath('org-1', 'dep-1'))
  })

  it('keeps the realm path when there is a realm', () => {
    expect(targetHref(realmPath('org-1', 'dep-1', 'realm-1', 'users'))).toBe(
      '/o/org-1/deployments/dep-1/realms/realm-1/users'
    )
  })

  it('is read as the identity space, with no realm', () => {
    expect(parsePath('/o/org-1/deployments/dep-1/identity')).toMatchObject({
      lv: 'i',
      orgId: 'org-1',
      deploymentId: 'dep-1',
      realmId: '',
      p: 'overview',
    })
  })

  it('sends every identity tab to that page while there is no realm', () => {
    const ids = { orgId: 'org-1', deploymentId: 'dep-1', realmId: '' }

    for (const tab of ['overview', 'users', 'roles', 'webhooks']) {
      expect(targetHref(spacePath('i', ids, tab))).toBe('/o/org-1/deployments/dep-1/identity')
    }
  })

  it('still sends the tabs to the realm once there is one', () => {
    const ids = { orgId: 'org-1', deploymentId: 'dep-1', realmId: 'realm-1' }

    expect(targetHref(spacePath('i', ids, 'users'))).toBe(
      '/o/org-1/deployments/dep-1/realms/realm-1/users'
    )
  })
})
