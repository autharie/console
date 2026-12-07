import { describe, expect, it } from 'vitest'

import { isValidCode, sanitizeCode, slugFromTitle } from './slug'

describe('slug', () => {
  it('derives a code from a title', () => {
    expect(slugFromTitle('Pro 2026')).toBe('pro-2026')
    expect(slugFromTitle('  Équipe  Plus!! ')).toBe('equipe-plus')
    expect(slugFromTitle('---')).toBe('')
  })

  it('caps the code at 64 characters without a trailing dash', () => {
    const slug = slugFromTitle(`${'a'.repeat(63)} b`)
    expect(slug).toBe('a'.repeat(63))
    expect(slugFromTitle('x'.repeat(100))).toHaveLength(64)
  })

  it('keeps lowercase letters, digits and dashes while typing', () => {
    expect(sanitizeCode('My_Code-1 ')).toBe('mycode-1')
  })

  it('accepts dash-separated groups only', () => {
    expect(isValidCode('pro-2026')).toBe(true)
    for (const bad of ['', '-a', 'a-', 'a--b', 'A', 'a_b', 'a'.repeat(65)]) {
      expect(isValidCode(bad)).toBe(false)
    }
  })
})
