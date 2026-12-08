import { describe, expect, it } from 'vitest'

import {
  addEntry,
  isLocalEntry,
  kindTitle,
  maskSecret,
  needsAccess,
  originValidator,
  primaryLabel,
  redirectValidator,
  removeEntry,
  stepperItems,
} from './application-flow'

describe('flow steps', () => {
  it('has an access step for everything but machine to machine', () => {
    expect(needsAccess('spa')).toBe(true)
    expect(needsAccess('web')).toBe(true)
    expect(needsAccess('native')).toBe(true)
    expect(needsAccess('m2m')).toBe(false)
  })

  it('labels the primary button by kind', () => {
    expect(primaryLabel('web')).toBe('Continue')
    expect(primaryLabel('m2m')).toBe('Create application')
  })

  it('builds the stepper', () => {
    expect(stepperItems('spa', 'application')).toEqual([
      { label: 'Application', status: 'current' },
      { label: 'Access', status: 'todo' },
    ])
    expect(stepperItems('spa', 'access')).toEqual([
      { label: 'Application', status: 'done' },
      { label: 'Access', status: 'current' },
    ])
    expect(stepperItems('m2m', 'application').map((s) => s.label)).toEqual(['Application', 'Ready'])
  })

  it('names the kinds', () => {
    expect(kindTitle('native')).toBe('Native app')
    expect(kindTitle('m2m')).toBe('Machine to machine')
  })
})

describe('list entries', () => {
  const redirect = redirectValidator('spa')

  it('adds a trimmed valid entry', () => {
    expect(addEntry([], ' https://a.com/cb ', redirect)).toEqual({
      entries: ['https://a.com/cb'],
      error: null,
      added: true,
    })
  })

  it('ignores a blank entry without error', () => {
    expect(addEntry(['https://a.com'], '  ', redirect)).toEqual({
      entries: ['https://a.com'],
      error: null,
      added: false,
    })
  })

  it('refuses a duplicate', () => {
    const result = addEntry(['https://a.com/cb'], 'https://a.com/cb', redirect)
    expect(result.added).toBe(false)
    expect(result.error).toContain('already')
    expect(result.entries).toEqual(['https://a.com/cb'])
  })

  it('refuses an invalid entry and keeps the list', () => {
    const result = addEntry([], 'http://a.com/cb', redirect)
    expect(result.added).toBe(false)
    expect(result.error).toBeTruthy()
    expect(result.entries).toEqual([])
  })

  it('refuses an eleventh entry', () => {
    const full = Array.from({ length: 10 }, (_, i) => `https://a.com/${i}`)
    const result = addEntry(full, 'https://a.com/x', redirect)
    expect(result.added).toBe(false)
    expect(result.entries).toHaveLength(10)
    expect(result.error).toBeTruthy()
  })

  it('applies the kind rules to redirects', () => {
    expect(redirectValidator('native')('fr.acme.app://oauth')).toBeNull()
    expect(redirectValidator('spa')('fr.acme.app://oauth')).toBeTruthy()
    expect(redirectValidator('web')('http://localhost:3000/cb')).toBeNull()
  })

  it('accepts origins without a path only', () => {
    expect(originValidator('https://app.example.com')).toBeNull()
    expect(originValidator('app.acme-sante.fr/dashboard')).toBeTruthy()
    expect(originValidator('https://app.example.com/x')).toBeTruthy()
  })

  it('removes an entry', () => {
    expect(removeEntry(['a', 'b', 'c'], 'b')).toEqual(['a', 'c'])
    expect(removeEntry(['a'], 'z')).toEqual(['a'])
  })

  it('flags plain http entries as local', () => {
    expect(isLocalEntry('http://localhost:5173/cb')).toBe(true)
    expect(isLocalEntry('https://a.com')).toBe(false)
  })
})

describe('secret mask', () => {
  it('masks to the same length and reveals on demand', () => {
    expect(maskSecret('abc', false)).toBe('•••')
    expect(maskSecret('abc', true)).toBe('abc')
  })
})
