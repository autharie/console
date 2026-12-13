import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { noLimits } from '../adapters/limits'
import type { CatalogueOffer } from '../types'
import { PlanColumns } from './plan-columns'

const offer = (code: string, inStock: boolean): CatalogueOffer => ({
  code,
  name: code,
  description: null,
  priceMinor: 0,
  vatRateBp: 2000,
  priceIncludingTaxMinor: 0,
  unit: 'per_deployment_month',
  limits: noLimits(),
  profile: 'free',
  availability: 'available',
  legacy: false,
  subscriptions: 0,
  inStock,
})

const render = (offers: CatalogueOffer[], value: string) =>
  renderToStaticMarkup(
    <PlanColumns offers={offers} value={value} onValueChange={() => undefined} />
  )

const buttons = (html: string) => html.match(/<button[^>]*>/g) ?? []

describe('plan columns', () => {
  it('spec-oplace-12 greys out an out of stock offer, labels it and disables it', () => {
    const html = render([offer('free', false), offer('launch', true)], 'launch')
    const [soldOut, open] = buttons(html)
    expect(soldOut).toContain('disabled=""')
    expect(open).not.toContain('disabled=""')
    expect(html.match(/Out of stock/g)).toHaveLength(1)
  })

  it('shows no label when every offer is in stock', () => {
    expect(render([offer('free', true)], 'free')).not.toContain('Out of stock')
  })
})
