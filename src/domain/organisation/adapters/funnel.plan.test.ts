import { describe, expect, it } from 'vitest'

import { MAU_SCALE, estimateCost, scaleCaption, scaleIndexOf } from './funnel'

const TIERS = [
  { name: 'Starter', basePrice: 49, includedMau: 1000, overagePerMau: 0.05 },
  { name: 'Business', basePrice: 390, includedMau: 25000, overagePerMau: 0.02 },
  { name: 'Enterprise', basePrice: 0, includedMau: 0, overagePerMau: 0 },
]

describe('estimateCost', () => {
  it('bills the base plus the extra users', () => {
    expect(estimateCost(TIERS[0], 8000)).toEqual({
      custom: false,
      base: 49,
      extraMau: 7000,
      extraCost: 350,
      total: 399,
    })
  })

  it('bills only the base inside the included volume', () => {
    expect(estimateCost(TIERS[1], 8000).total).toBe(390)
  })

  it('has no price for the sales offer', () => {
    expect(estimateCost(TIERS[2], 8000).custom).toBe(true)
  })
})

describe('user scale', () => {
  it('is increasing and ends open-ended', () => {
    const values = MAU_SCALE.map((s) => s.value)
    expect([...values].sort((a, b) => a - b)).toEqual(values)
    expect(MAU_SCALE[MAU_SCALE.length - 1].label).toBe('+10M')
  })

  it('snaps a volume to the stop that covers it', () => {
    expect(scaleIndexOf(0)).toBe(0)
    expect(scaleIndexOf(500)).toBe(2)
    expect(scaleIndexOf(501)).toBe(3)
    expect(scaleCaption(10_000)).toBe('Up to 10k users')
    expect(scaleCaption(10_000_001)).toBe('More than 10M users')
  })

  it('quotes the open-ended stop instead of pricing it', () => {
    expect(estimateCost(TIERS[1], 10_000_001).custom).toBe(true)
  })
})
