import { describe, expect, it } from 'vitest'

import { createImportantGate } from './important'

describe('createImportantGate', () => {
  it('spec-ann2-21 hands out the important announcement of the first answer, once', () => {
    const gate = createImportantGate()

    expect(gate.first({ id: 'a' })).toEqual({ id: 'a' })
    expect(gate.first({ id: 'a' })).toBeNull()
  })

  it('leaves an announcement published after the load for the next one', () => {
    const gate = createImportantGate()

    expect(gate.first(null)).toBeNull()
    expect(gate.first({ id: 'published mid-session' })).toBeNull()
  })

  it('reads an absent important announcement as none', () => {
    expect(createImportantGate().first(undefined)).toBeNull()
  })
})
