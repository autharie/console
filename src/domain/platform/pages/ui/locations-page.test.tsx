import type { ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { toLocations } from '../../adapters/location'
import { LocationsPage } from './locations-page'

type Props = ComponentProps<typeof LocationsPage>

const ignore = () => undefined

const rows = toLocations([
  { provider: 'scaleway', region: 'nl-ams', open: true, max_clusters: 2, clusters_in_use: 2 },
  { provider: 'scaleway', region: 'fr-par', open: false, max_clusters: null, clusters_in_use: 0 },
])

const render = (overrides: Partial<Props> = {}) =>
  renderToStaticMarkup(
    <LocationsPage
      rows={rows}
      providerName={() => 'Scaleway'}
      canOperate
      onNew={ignore}
      onEdit={ignore}
      onDelete={ignore}
      {...overrides}
    />
  )

describe('locations page', () => {
  it('shows the status, the usage and a full location', () => {
    const html = render()
    expect(html).toContain('Scaleway')
    expect(html).toContain('Closed')
    expect(html).toContain('0 clusters, no cap')
    expect(html).toContain('Full (2/2)')
  })

  it('offers the changes to a fleet operator only', () => {
    expect(render()).toContain('Add location')
    expect(render()).toContain('aria-label="Edit scaleway/nl-ams"')
    const readOnly = render({ canOperate: false })
    expect(readOnly).not.toContain('Add location')
    expect(readOnly).not.toContain('Edit scaleway/nl-ams')
  })

  it('says why a location with clusters cannot be removed', () => {
    expect(render()).toMatch(/title="2 clusters still run here[^"]*"/)
  })
})
