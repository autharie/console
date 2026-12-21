import { describe, expect, it } from 'vitest'

import {
  SUB,
  applicationPath,
  identityPendingPath,
  parsePath,
  realmPath,
  spacePath,
  targetHref,
} from './nav'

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

    for (const tab of ['overview', 'users', 'organisations', 'roles', 'webhooks']) {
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

describe('the application page', () => {
  it('has a path per application, and a tab only when it is not the overview', () => {
    expect(targetHref(applicationPath('o', 'd', 'r', 'a1'))).toBe(
      '/o/o/deployments/d/realms/r/applications/a1'
    )
    expect(targetHref(applicationPath('o', 'd', 'r', 'a1', 'overview'))).toBe(
      '/o/o/deployments/d/realms/r/applications/a1'
    )
    expect(targetHref(applicationPath('o', 'd', 'r', 'a1', 'access'))).toBe(
      '/o/o/deployments/d/realms/r/applications/a1?tab=access'
    )
  })

  it('keeps the Applications tab selected', () => {
    expect(parsePath('/o/o/deployments/d/realms/r/applications/a1')).toMatchObject({
      lv: 'i',
      p: 'applications',
      rest: ['a1'],
    })
  })
})

describe('the branding navigation', () => {
  const branding = '/o/o/deployments/d/realms/r/branding'

  it('has Custom domains in Login and only Themes in Authentication', () => {
    const groups = Object.fromEntries(SUB['i-branding'])
    expect(groups.Login).toEqual([['domains', 'Custom domains']])
    expect(groups.Authentication).toEqual([['themes', 'Themes']])
  })

  it('keeps Themes selected on the list and on a theme', () => {
    expect(parsePath(`${branding}/themes`)).toMatchObject({ sub: 'themes', screen: 'page' })
    expect(parsePath(`${branding}/themes/t1`)).toMatchObject({ sub: 'themes', screen: 'page' })
  })

  it('opens the page editor of a theme full screen, like the email builder', () => {
    expect(parsePath(`${branding}/themes/t1/pages/login/edit`)).toMatchObject({
      sub: 'themes',
      screen: 'builder',
      rest: ['themes', 't1', 'pages', 'login', 'edit'],
    })
    expect(parsePath(`${branding}/templates/e1/edit`)).toMatchObject({ screen: 'builder' })
    expect(parsePath(`${branding}/pages/login/edit`)).toMatchObject({ screen: 'page' })
  })

  it('opens the preview of a default page full screen, and the default theme in the layout', () => {
    expect(parsePath(`${branding}/themes/default/pages/login`)).toMatchObject({ screen: 'builder' })
    expect(parsePath(`${branding}/themes/default`)).toMatchObject({ screen: 'page' })
  })
})

describe('the agents navigation', () => {
  const agents = '/o/o/deployments/d/realms/r/agents'

  it('splits agents into five sub-pages, settings last', () => {
    const keys = SUB['i-agents'].flatMap(([, items]) => items.map(([key]) => key))
    expect(keys).toEqual(['clients', 'servers', 'policies', 'activity', 'settings'])
  })

  it('selects the sub-page of the path, and Agents by default', () => {
    expect(parsePath(`${agents}/policies`)).toMatchObject({ p: 'agents', sub: 'policies' })
    expect(parsePath(`${agents}/clients`)).toMatchObject({ sub: 'clients' })
    expect(parsePath(agents)).toMatchObject({ sub: 'clients' })
  })
})
