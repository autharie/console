import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { CardContent } from '../../card'
import { AnnouncementCard } from './announcement-card'

const content: CardContent = {
  title: 'Backups you can schedule',
  category: 'improvement',
  imageUrl: null,
  date: 'Dec 7',
  points: [
    { icon: 'calendar', title: 'Pick a window', text: 'Daily or weekly.' },
    { icon: 'shield', title: 'Kept <b>safe</b>', text: '<b>Encrypted</b> & "quoted"\nsecond line' },
  ],
  action: null,
}

const render = (overrides: Partial<CardContent> = {}) =>
  renderToStaticMarkup(<AnnouncementCard content={{ ...content, ...overrides }} />)

describe('AnnouncementCard', () => {
  it('spec-ann2-20 shows the category, the title, the date and every point', () => {
    const html = render()

    expect(html).toContain('Improvement')
    expect(html).toContain('Backups you can schedule')
    expect(html).toContain('Dec 7')
    expect(html).toContain('Pick a window')
    expect(html).toContain('Daily or weekly.')
    expect(html.match(/<li/g)).toHaveLength(2)
  })

  it('spec-ann2-20 shows a point as text, never as markup', () => {
    const html = render()

    expect(html).not.toContain('<b>')
    expect(html).toContain('Kept &lt;b&gt;safe&lt;/b&gt;')
    expect(html).toContain('&lt;b&gt;Encrypted&lt;/b&gt; &amp; &quot;quoted&quot;')
  })

  it('spec-ann2-20 shows the image when there is one and a header of the category otherwise', () => {
    const withImage = render({ imageUrl: 'https://api.test/announcement-images/abc' })
    const without = render()

    expect(withImage).toContain('<img src="https://api.test/announcement-images/abc"')
    expect(without).not.toContain('<img')
    expect(without).toContain('from-ok-soft')
  })

  it('spec-ann2-20 opens an outside address in a new tab and a console page in place', () => {
    const outside = render({
      action: { label: 'Read the docs', href: 'https://autharie.fr/docs', target: null },
    })
    const inside = render({
      action: {
        label: 'Open backups',
        href: '/o/org-1/deployments',
        target: { to: '/o/$orgId/deployments', params: { orgId: 'org-1' } },
      },
    })

    expect(outside).toContain('href="https://autharie.fr/docs"')
    expect(outside).toContain('target="_blank"')
    expect(outside).toContain('rel="noreferrer noopener"')
    expect(inside).toContain('href="/o/org-1/deployments"')
    expect(inside).not.toContain('target="_blank"')
    expect(inside).toContain('Open backups')
  })

  it('spec-ann2-22 shows no button without an action', () => {
    expect(render()).not.toContain('<a ')
  })
})
