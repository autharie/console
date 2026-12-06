import { describe, expect, it } from 'vitest'

import { pickedVersion, versionsNote } from './dataplane-versions'

describe('versionsNote', () => {
  it('says nothing while the answer is loading or when versions are offered', () => {
    expect(versionsNote(undefined)).toBeUndefined()
    expect(versionsNote({ data: ['0.0.3'], minimum: '0.0.2' })).toBeUndefined()
  })

  it('names the missing setting when upgrades are off', () => {
    expect(versionsNote({ data: [], minimum: null })).toContain('DATAPLANE_UPGRADE_MIN_VERSION')
  })

  it('names the minimum when nothing above it is published', () => {
    expect(versionsNote({ data: [], minimum: '0.1.0' })).toContain('0.1.0')
  })
})

describe('pickedVersion', () => {
  it('keeps a version that is offered', () => {
    expect(pickedVersion('0.0.2', ['0.0.3', '0.0.2'])).toBe('0.0.2')
  })

  it('falls back to the newest, or nothing', () => {
    expect(pickedVersion('', ['0.0.3', '0.0.2'])).toBe('0.0.3')
    expect(pickedVersion('1.4.3', ['0.0.3'])).toBe('0.0.3')
    expect(pickedVersion('', [])).toBe('')
  })
})
