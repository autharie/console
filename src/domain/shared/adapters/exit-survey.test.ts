import { describe, expect, it } from 'vitest'

import { EXIT_REASONS, MAX_COMMENT, reasonLabel, surveyBody } from './exit-survey'

describe('reasonLabel', () => {
  it('maps every code to its label', () => {
    expect(EXIT_REASONS).toHaveLength(6)
    expect(reasonLabel('too_expensive')).toBe('Too expensive')
    expect(reasonLabel('moving_away')).toBe('Moving to another solution')
    expect(reasonLabel('project_finished')).toBe('Project finished or test is over')
  })
  it('shows an unknown code as it is', () => {
    expect(reasonLabel('new_code')).toBe('new_code')
  })
})

describe('surveyBody', () => {
  it('needs a reason', () => {
    expect(surveyBody('d1', { reason: '', score: 3, comment: 'x' })).toBeNull()
  })
  it('keeps only the reason when the rest is empty', () => {
    expect(surveyBody('d1', { reason: 'other', score: 0, comment: '   ' })).toEqual({
      deployment_id: 'd1',
      reason: 'other',
    })
  })
  it('turns carriage returns into line breaks and tabs into spaces', () => {
    expect(surveyBody('d1', { reason: 'other', score: 0, comment: 'a\r\nb\tc\rd' })).toEqual({
      deployment_id: 'd1',
      reason: 'other',
      comment: 'a\nb c\nd',
    })
  })
  it('sends score and trimmed comment', () => {
    expect(surveyBody('d1', { reason: 'feature_missing', score: 4, comment: ' SAML ' })).toEqual({
      deployment_id: 'd1',
      reason: 'feature_missing',
      score: 4,
      comment: 'SAML',
    })
  })
  it('drops an out of range score and caps the comment', () => {
    const body = surveyBody('d1', {
      reason: 'other',
      score: 9,
      comment: 'a'.repeat(MAX_COMMENT + 50),
    })
    expect(body?.score).toBeUndefined()
    expect(body?.comment).toHaveLength(MAX_COMMENT)
  })
})
