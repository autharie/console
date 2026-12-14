import { describe, expect, it } from 'vitest'

import { clearDraft, draftKey, draftOf, lookOf, patchDraft, setLook } from './look-store'

const dark = { c: '#FFFF00', bg: '#0F0E15', card: '#1A1820', text: '#F4F2F7' }
const ids = { orgId: 'o', deploymentId: 'd', realmId: 'r' }

describe('appearance drafts', () => {
  it('keeps one draft per theme of a realm', () => {
    expect(draftKey(ids, 'noel')).toBe('d/r/noel')
    patchDraft('d/r/noel', { c: '#000000' })
    expect(draftOf('d/r/noel')).toEqual({ c: '#000000' })
    expect(draftOf('d/r/paques')).toEqual({})
    clearDraft('d/r/noel')
  })

  it('carries edits to the dark palette and its removal until cleared', () => {
    patchDraft('d/r/t', { dark })
    expect(draftOf('d/r/t').dark).toEqual(dark)
    patchDraft('d/r/t', { dark: null })
    expect(draftOf('d/r/t').dark).toBeNull()
    patchDraft('d/r/t', { c: '#000000' })
    expect(draftOf('d/r/t')).toMatchObject({ c: '#000000', dark: null })
    clearDraft('d/r/t')
    expect(draftOf('d/r/t')).toEqual({})
  })

  it('keeps the font and the palette mode out of the draft, in the local look', () => {
    patchDraft('d/r/t', { font: 'mono', mode: 'dark', radius: 6 })
    expect(draftOf('d/r/t')).toEqual({ radius: 6 })
    expect(lookOf()).toEqual({ font: 'mono', mode: 'dark' })
    setLook({ font: 'roboto', mode: 'light' })
    expect(lookOf()).toEqual({ font: 'roboto', mode: 'light' })
    clearDraft('d/r/t')
  })
})
