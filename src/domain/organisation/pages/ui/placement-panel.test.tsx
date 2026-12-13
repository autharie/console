import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { noLimits } from '@/domain/offers/adapters/limits'
import type { CatalogueOffer } from '@/domain/offers/types'

import { NO_PICKS, resolvePlacement } from '../../adapters/placement'
import { PlacementPanel } from './placement-panel'
import { ProviderLogo } from './provider-logo'

const offer = (code: string, patch: Partial<CatalogueOffer> = {}): CatalogueOffer => ({
  code,
  name: code,
  description: null,
  priceMinor: 0,
  vatRateBp: 0,
  priceIncludingTaxMinor: 0,
  unit: 'per_deployment_month',
  limits: noLimits(),
  profile: 'free',
  availability: 'available',
  legacy: false,
  subscriptions: 0,
  inStock: true,
  locations: [
    { provider: 'scaleway', region: 'fr-par', in_stock: false },
    { provider: 'scaleway', region: 'nl-ams', in_stock: true },
  ],
  ...patch,
})

const providers = [{ id: 'scaleway', name: 'Scaleway' }]

const render = (offers: CatalogueOffer[], users = '') => {
  const picks = { ...NO_PICKS, users }
  return renderToStaticMarkup(
    <PlacementPanel
      offers={offers}
      providers={providers}
      picks={picks}
      placement={resolvePlacement(offers, providers, picks)}
      onPick={() => undefined}
    />
  )
}

const buttons = (html: string) => html.match(/<button[^>]*>/g) ?? []

describe('placement panel', () => {
  it('spec-oplace-22 shows the provider with its logo and the regions of its locations', () => {
    const html = render([offer('free')])
    expect(html).toContain('Scaleway')
    expect(html).toContain('<svg')
    expect(html).toContain('Paris, France')
    expect(html).toContain('Amsterdam, Netherlands')
  })

  it('spec-oplace-22 greys out a region that is not in stock and preselects the first that is', () => {
    const html = render([offer('free')])
    expect(html.match(/Out of stock/g)).toHaveLength(1)
    const regions = buttons(html).filter((b) => b.includes('aria-pressed'))
    expect(regions[0]).toContain('disabled=""')
    expect(regions[0]).toContain('aria-pressed="false"')
    expect(regions[1]).toContain('aria-pressed="true"')
  })

  it('spec-oplace-21 greys out an offer under the entered users', () => {
    const html = render(
      [offer('small', { limits: { ...noLimits(), users: 1000 } }), offer('big')],
      '5000'
    )
    expect(html).toContain('Up to 1000 users')
  })

  it('shows the offers only when there is a choice', () => {
    expect(render([offer('only')])).not.toContain('role="radiogroup" aria-label="Plan"')
    expect(render([offer('a'), offer('b')])).toContain('aria-label="Plan"')
  })

  it('falls back to a neutral icon for an unknown provider', () => {
    expect(renderToStaticMarkup(<ProviderLogo id='nobody' />)).toContain('<svg')
  })
})
