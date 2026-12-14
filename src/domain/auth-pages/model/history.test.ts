import { describe, expect, it } from 'vitest'

import type { PageDoc } from '../types'
import { historyReducer, initialHistory } from './history'

const a: PageDoc = { tree: [] }
const b: PageDoc = { tree: [{ id: 'x', type: 'spacer', p: { h: 8 } }] }

describe('historyReducer load', () => {
  it('replaces the document and clears the history', () => {
    const edited = historyReducer(initialHistory(a), {
      type: 'commit',
      update: () => b,
      key: 'k',
      now: 1,
    })
    expect(edited.dirty).toBe(true)
    const loaded = historyReducer(edited, { type: 'load', doc: a })
    expect(loaded).toEqual(initialHistory(a))
  })
})
