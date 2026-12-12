import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { OrganisationPicker } from './organisation-picker'

const organisations = [
  { id: 'a', name: 'Acme', slug: 'acme' },
  { id: 'b', name: 'Bolt', slug: 'bolt' },
]
const ignore = () => undefined

const render = (selected: string[], loading = false, list = organisations) =>
  renderToStaticMarkup(
    <OrganisationPicker
      organisations={list}
      loading={loading}
      selected={selected}
      error={undefined}
      onChange={ignore}
    />
  )

describe('organisation picker', () => {
  it('lists the organisations and counts the selection', () => {
    const html = render(['a'])
    expect(html).toContain('Acme')
    expect(html).toContain('Bolt')
    expect(html).toContain('1 selected')
  })

  it('shows a selected organisation that is gone', () => {
    expect(render(['zzzzzzzz-1'])).toContain('An organisation that is gone')
  })

  it('says when there is none', () => {
    expect(render([], false, [])).toContain('No organisation yet.')
    expect(render([], true, [])).toContain('Loading organisations…')
  })
})
