import { describe, expect, it } from 'vitest'

import { EMPTY_PUBLISH_FORM, validatePublish } from './publish'

const form = (patch: Partial<typeof EMPTY_PUBLISH_FORM>) => ({ ...EMPTY_PUBLISH_FORM, ...patch })

describe('validatePublish', () => {
  it('requires an exact version', () => {
    expect(validatePublish(form({}))).toEqual({ errors: { version: 'A version is required.' } })
    expect(validatePublish(form({ version: 'latest' }))).toMatchObject({
      errors: { version: expect.stringContaining("'latest'") },
    })
  })

  it('rejects a bad step and a step equal to the version', () => {
    expect(validatePublish(form({ version: '26.0.1', stepsThrough: '25.0.0, x' }))).toEqual({
      errors: { stepsThrough: "'x' is not a version." },
    })
    expect(validatePublish(form({ version: '26.0.1', stepsThrough: '26.0.1' }))).toEqual({
      errors: { stepsThrough: 'A version cannot be a step towards itself.' },
    })
  })

  it('rejects a bad minimum operator', () => {
    expect(validatePublish(form({ version: '26.0.1', minimumOperatorVersion: 'v1' }))).toEqual({
      errors: { minimumOperatorVersion: "'v1' is not a version." },
    })
  })

  it('sends only what is filled', () => {
    expect(validatePublish(form({ version: ' 26.0.1 ', risk: 'config' }))).toEqual({
      request: { version: '26.0.1', risk: 'config' },
    })
    expect(
      validatePublish(
        form({
          version: '26.0.1',
          notes: ' hi ',
          stepsThrough: '26.0.0, 25.9.0,',
          minimumOperatorVersion: '1.4.0',
        })
      )
    ).toEqual({
      request: {
        version: '26.0.1',
        risk: 'none',
        notes: 'hi',
        steps_through: ['26.0.0', '25.9.0'],
        minimum_operator_version: '1.4.0',
      },
    })
  })
})
