import { describe, expect, it } from 'vitest'

import type { PageDoc } from '../types'
import { historyReducer, initialHistory } from './history'

const a: PageDoc = { va: 'center', tree: [] }
const b: PageDoc = { va: 'top', tree: [] }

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
