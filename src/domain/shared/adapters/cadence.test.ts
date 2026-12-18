import { describe, expect, it } from 'vitest'

import { CADENCE_OPTIONS, cadenceLabel, cadenceMeaning, firstDayOf } from './cadence'

describe('billing cadence wording', () => {
  it('names the two cadences', () => {
    expect(CADENCE_OPTIONS.map((o) => o.value)).toEqual(['monthly', 'hourly'])
    expect(cadenceLabel('monthly')).toBe('Monthly')
    expect(cadenceLabel('hourly')).toBe('Hourly')
  })

  it('says what a deleted deployment owes under each cadence', () => {
    expect(cadenceMeaning('monthly')).toContain(
      'deleted deployment still owes the rest of the month'
    )
    expect(cadenceMeaning('hourly')).toContain('to the second')
  })

  it('reads a period as its first day', () => {
    expect(firstDayOf('2027-01')).toBe('1 January 2027')
    expect(firstDayOf('garbage')).toBe('garbage')
  })
})
