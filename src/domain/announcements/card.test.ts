import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { imageUrlOf, isHttpsUrl, toCardAction, toCardContent } from './card'

const here = { orgId: 'org-1', deploymentId: 'dep-1', realmId: '' }
const KEY = '0123456789abcdef0123456789abcdef'

const action = (target: Schemas.AnnouncementActionTarget): Schemas.AnnouncementAction => ({
  label: 'Open',
  target,
})

describe('toCardAction', () => {
  it('opens an https address in a new tab', () => {
    expect(toCardAction(action({ kind: 'url', url: 'https://autharie.fr/docs' }), here)).toEqual({
      label: 'Open',
      href: 'https://autharie.fr/docs',
      target: null,
    })
  })

  it('shows no button for an address that is not https', () => {
    for (const url of ['http://autharie.fr', 'javascript:alert(1)', '//autharie.fr', 'https://']) {
      expect(toCardAction(action({ kind: 'url', url }), here), url).toBeNull()
    }
  })

  it('spec-ann2-22 resolves a page with the ids of the current page', () => {
    expect(toCardAction(action({ kind: 'page', page: 'deployment.backups' }), here)).toEqual({
      label: 'Open',
      href: '/o/org-1/deployments/dep-1/backups',
      target: {
        to: '/o/$orgId/deployments/$deploymentId/backups',
        params: { orgId: 'org-1', deploymentId: 'dep-1' },
      },
    })
  })

  it('spec-ann2-22 shows no button for a page this console does not know', () => {
    expect(toCardAction(action({ kind: 'page', page: 'deployment.nothing' }), here)).toBeNull()
    expect(toCardAction(null, here)).toBeNull()
    expect(toCardAction(undefined, here)).toBeNull()
  })
})

describe('imageUrlOf', () => {
  it('reads the image under the API root', () => {
    expect(imageUrlOf(`/announcement-images/${KEY}`, 'https://api.autharie.fr/')).toBe(
      `https://api.autharie.fr/announcement-images/${KEY}`
    )
  })

  it('shows no image for a path that is not an image path of this API', () => {
    for (const path of [null, undefined, '', 'https://elsewhere.test/x.png', '/platform/tenants']) {
      expect(imageUrlOf(path, 'https://api.autharie.fr')).toBeNull()
    }
    expect(imageUrlOf(`/announcement-images/${KEY}/../x`, 'https://api.autharie.fr')).toBeNull()
  })
})

describe('toCardContent', () => {
  it('dates a card by its publication, or by its creation while it is a draft', () => {
    const announcement = {
      title: 'Title',
      category: 'fix',
      points: [{ icon: 'wrench', title: 'A point', text: 'What changed.' }],
      created_at: '2026-12-01T10:00:00Z',
    } satisfies Parameters<typeof toCardContent>[0]

    expect(toCardContent(announcement, here, 'https://api.test').date).toBe('Dec 1')
    expect(
      toCardContent(
        { ...announcement, published_at: '2026-12-07T10:00:00Z' },
        here,
        'https://api.test'
      ).date
    ).toBe('Dec 7')
  })
})

describe('isHttpsUrl', () => {
  it('accepts an absolute https address and nothing else', () => {
    expect(isHttpsUrl('https://autharie.fr')).toBe(true)
    expect(isHttpsUrl('HTTPS://autharie.fr/a?b=c')).toBe(true)
    expect(isHttpsUrl('http://autharie.fr')).toBe(false)
    expect(isHttpsUrl('autharie.fr')).toBe(false)
  })
})
