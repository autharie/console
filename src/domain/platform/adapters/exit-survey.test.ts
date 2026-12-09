import { describe, expect, it } from 'vitest'

import { averageText, scoreText, shareOf, toExitView } from './exit-survey'

describe('shareOf', () => {
  it('rounds to a whole percent and survives an empty total', () => {
    expect(shareOf(1, 3)).toBe(33)
    expect(shareOf(2, 3)).toBe(67)
    expect(shareOf(0, 0)).toBe(0)
  })
})

describe('averageText and scoreText', () => {
  it('shows one decimal and a dash when missing', () => {
    expect(averageText(4.25)).toBe('4.3 / 5')
    expect(averageText(3)).toBe('3.0 / 5')
    expect(averageText(null)).toBe('—')
    expect(averageText(undefined)).toBe('—')
    expect(scoreText(4)).toBe('4 / 5')
    expect(scoreText(null)).toBe('—')
  })
})

describe('toExitView', () => {
  const answer = (n: number) => ({
    id: `a${n}`,
    organisation_id: 'o',
    reason: 'too_expensive' as const,
    score: null,
    comment: null,
    created_at: '2026-01-10T12:30:00Z',
  })
  it('orders reasons by count, with labels, shares and bar widths', () => {
    const view = toExitView({
      total: 4,
      average_score: 3.5,
      reasons: [
        { reason: 'other', count: 1 },
        { reason: 'too_expensive', count: 3 },
      ],
      recent: [],
    })
    expect(view.average).toBe('3.5 / 5')
    expect(view.reasons).toEqual([
      { reason: 'Too expensive', count: 3, share: 75, width: 100 },
      { reason: 'Other', count: 1, share: 25, width: (1 / 3) * 100 },
    ])
  })
  it('keeps the 20 most recent answers and fills blanks', () => {
    const view = toExitView({
      total: 30,
      average_score: null,
      reasons: [],
      recent: Array.from({ length: 25 }, (_, i) => answer(i)),
    })
    expect(view.recent).toHaveLength(20)
    expect(view.recent[0]).toEqual({
      id: 'a0',
      date: 'Jan 10 12:30',
      reason: 'Too expensive',
      score: '—',
      comment: '—',
    })
    expect(view.average).toBe('—')
  })
})
