import { describe, expect, it } from 'vitest'

import { clearDraft, getDraft, patchDraft } from './auth-pages.db'

const dark = { c: '#FFFF00', bg: '#0F0E15', card: '#1A1820', text: '#F4F2F7' }

describe('theme draft', () => {
  it('carries edits to the dark palette and its removal until cleared', () => {
    patchDraft('d/r', { dark })
    expect(getDraft('d/r').dark).toEqual(dark)
    patchDraft('d/r', { dark: null })
    expect(getDraft('d/r').dark).toBeNull()
    patchDraft('d/r', { c: '#000000' })
    expect(getDraft('d/r')).toMatchObject({ c: '#000000', dark: null })
    clearDraft('d/r')
    expect(getDraft('d/r')).toEqual({})
  })
})
