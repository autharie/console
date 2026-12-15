import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { formatPrice, offerCards, offerLabel, offerSpec } from './offer'

const resources = { cpu_millis: 2000, memory_mib: 4096, storage_gib: 20 }

describe('offer', () => {
  it('labels API offers with the console names', () => {
    expect(offerLabel('free')).toBe('Free')
    expect(offerLabel('launch')).toBe('Launch')
    expect(offerLabel('dev')).toBe('Dev')
    expect(offerLabel('starter')).toBe('Starter')
    expect(offerLabel('standard')).toBe('Business')
    expect(offerLabel('scale')).toBe('Enterprise')
    expect(offerLabel('private')).toBe('Enterprise')
    expect(offerLabel('sandbox')).toBe('Sandbox')
    expect(offerLabel(null)).toBe('Custom')
  })

  it('writes the sizing from resources', () => {
    expect(offerSpec(resources)).toBe('2 vCPU · 4 GiB · 20 GiB database')
    expect(offerSpec({ cpu_millis: 250, memory_mib: 512, storage_gib: 1 })).toBe(
      '0.3 vCPU · 0.5 GiB · 1 GiB database'
    )
  })

  it('formats prices from minor units', () => {
    expect(formatPrice(39000, 'eur')).toBe('€390')
    expect(formatPrice(4950, 'eur')).toBe('€49.50')
    expect(formatPrice(1000, 'chf')).toBe('CHF 10')
  })

  it('joins offers and tiers, keeping offers without a tier', () => {
    const cards = offerCards(
      [
        {
          code: 'biz',
          name: 'Business',
          offer: 'standard',
          monthly_price: 39000,
          currency: 'eur',
        } as Schemas.TierResponse,
      ],
      [
        { offer: 'standard', open: true, resources, shares_a_cluster: true },
        { offer: 'scale', open: false, opened_by: 'Business', resources, shares_a_cluster: true },
      ]
    )
    expect(cards.map((c) => [c.code, c.name, c.price, c.open, c.openedBy])).toEqual([
      ['biz', 'Business', '€390', true, null],
      ['', 'Enterprise', '—', false, 'Business'],
    ])
  })
})
