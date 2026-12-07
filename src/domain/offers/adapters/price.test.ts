import { describe, expect, it } from 'vitest'

import {
  euroInput,
  formatEuros,
  parseEuros,
  parsePercent,
  priceLine,
  unitLabel,
  withVat,
} from './price'

describe('price formatting', () => {
  it('shows whole euros without decimals and others with two', () => {
    expect(formatEuros(4900)).toBe('€49')
    expect(formatEuros(4950)).toBe('€49.50')
    expect(formatEuros(5)).toBe('€0.05')
    expect(formatEuros(123456700)).toBe('€1,234,567')
  })

  it('says Free for a zero price', () => {
    expect(priceLine(0)).toBe('Free')
    expect(priceLine(4900)).toBe('€49 TTC / month')
  })

  it('names a unit of measure', () => {
    expect(unitLabel('per_deployment_hour')).toBe('Per hour')
    expect(unitLabel('per_deployment_month')).toBe('Per month')
  })

  it('fills the input with two decimals', () => {
    expect(euroInput(4900)).toBe('49.00')
    expect(euroInput(5)).toBe('0.05')
    expect(euroInput(0)).toBe('0.00')
  })
})

describe('euro parsing', () => {
  it('converts to minor units without float drift', () => {
    expect(parseEuros('49')).toBe(4900)
    expect(parseEuros('49.9')).toBe(4990)
    expect(parseEuros('0.29')).toBe(29)
    expect(parseEuros(' 19,99 ')).toBe(1999)
    expect(parseEuros('0')).toBe(0)
  })

  it('refuses what is not a price', () => {
    for (const bad of ['', 'abc', '-1', '1.234', '1.', '.5', '1e3', '9999999999']) {
      expect(parseEuros(bad)).toBeNull()
    }
  })
})

describe('VAT', () => {
  it('adds the rate to a price and rounds to the cent', () => {
    expect(withVat(1000, 2000)).toBe(1200)
    expect(withVat(10_000, 550)).toBe(10_550)
    expect(withVat(4900, 0)).toBe(4900)
    expect(withVat(333, 2000)).toBe(400)
  })

  it('reads a percentage as basis points', () => {
    expect(parsePercent('20')).toBe(2000)
    expect(parsePercent('5.5')).toBe(550)
    expect(parsePercent(' 19,6 ')).toBe(1960)
    expect(parsePercent('0')).toBe(0)
    expect(parsePercent('100')).toBe(10_000)
  })

  it('refuses what is not a rate', () => {
    for (const bad of ['', 'abc', '-1', '101', '5.555', '1e1', '20 %']) {
      expect(parsePercent(bad)).toBeNull()
    }
  })
})
