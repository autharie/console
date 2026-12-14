import { describe, expect, it } from 'vitest'

import { presetDoc } from '../model/presets'
import { addNode, isFailure } from '../model/tree'
import type { MailDoc } from '../types'
import { editorReducer, initEditor, type EditorState } from './reducer'

const added = (doc: MailDoc): MailDoc => {
  const result = addNode(doc, null, 'spacer')
  if (!result || isFailure(result)) throw new Error('edit refused')
  return result.doc
}

const commit = (state: EditorState, doc: MailDoc, key: string, now: number) =>
  editorReducer(state, { type: 'commit', doc, key, now })

describe('the dirty flag', () => {
  it('starts clean and turns dirty on an edit', () => {
    const start = initEditor(presetDoc('magic_link'))
    expect(start.dirty).toBe(false)
    expect(commit(start, added(start.doc), 'a', 0).dirty).toBe(true)
  })

  it('stays clean through save, undo and redo only when they come back to the saved document', () => {
    const start = initEditor(presetDoc('magic_link'))
    const edited = commit(start, added(start.doc), 'a', 0)
    const saved = editorReducer(edited, { type: 'saved', doc: edited.doc })
    expect(saved.dirty).toBe(false)
    const undone = editorReducer(saved, { type: 'undo' })
    expect(undone.dirty).toBe(true)
    const redone = editorReducer(undone, { type: 'redo' })
    expect(redone.dirty).toBe(false)
  })

  it('is clean again when an undo returns to the saved document', () => {
    const start = initEditor(presetDoc('magic_link'))
    const edited = commit(start, added(start.doc), 'a', 0)
    expect(editorReducer(edited, { type: 'undo' }).dirty).toBe(false)
  })

  it('stays dirty when the document changed while the save was running', () => {
    const start = initEditor(presetDoc('magic_link'))
    const first = commit(start, added(start.doc), 'a', 0)
    const second = commit(first, added(first.doc), 'b', 10_000)
    const saved = editorReducer(second, { type: 'saved', doc: first.doc })
    expect(saved.dirty).toBe(true)
    expect(editorReducer(saved, { type: 'undo' }).dirty).toBe(false)
  })
})
