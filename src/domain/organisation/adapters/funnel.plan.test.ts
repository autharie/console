import { describe, expect, it } from 'vitest'

import { estimateCost } from './funnel'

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
