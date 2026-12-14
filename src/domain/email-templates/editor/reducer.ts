import { COALESCE_MS, HISTORY_LIMIT } from '../data/builder-constants'
import { findNode } from '../model/tree'
import type { MailDoc } from '../types'

export type EditorState = {
  doc: MailDoc
  saved: MailDoc
  sel: string | null
  past: MailDoc[]
  future: MailDoc[]
  lastKey: string | null
  lastAt: number
  dirty: boolean
}

export type EditorAction =
  | { type: 'commit'; doc: MailDoc; sel?: string | null; key: string; now: number }
  | { type: 'select'; id: string | null }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'saved'; doc: MailDoc }

export const initEditor = (doc: MailDoc): EditorState => ({
  doc,
  saved: doc,
  sel: null,
  past: [],
  future: [],
  lastKey: null,
  lastAt: 0,
  dirty: false,
})

const same = (a: MailDoc, b: MailDoc) => a === b || JSON.stringify(a) === JSON.stringify(b)

const keepSelection = (doc: MailDoc, sel: string | null) =>
  sel && findNode(doc.root, sel) ? sel : null

function commit(state: EditorState, action: Extract<EditorAction, { type: 'commit' }>) {
  const coalesce = action.key === state.lastKey && action.now - state.lastAt <= COALESCE_MS
  const past = coalesce ? state.past : [...state.past, state.doc].slice(-HISTORY_LIMIT)
  return {
    ...state,
    doc: action.doc,
    sel: action.sel === undefined ? state.sel : action.sel,
    past,
    future: coalesce ? state.future : [],
    lastKey: action.key,
    lastAt: action.now,
    dirty: !same(action.doc, state.saved),
  }
}

function undo(state: EditorState): EditorState {
  const previous = state.past.at(-1)
  if (!previous) return state
  return {
    ...state,
    doc: previous,
    sel: keepSelection(previous, state.sel),
    past: state.past.slice(0, -1),
    future: [...state.future, state.doc],
    lastKey: null,
    dirty: !same(previous, state.saved),
  }
}

function redo(state: EditorState): EditorState {
  const next = state.future.at(-1)
  if (!next) return state
  return {
    ...state,
    doc: next,
    sel: keepSelection(next, state.sel),
    past: [...state.past, state.doc],
    future: state.future.slice(0, -1),
    lastKey: null,
    dirty: !same(next, state.saved),
  }
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'commit':
      return commit(state, action)
    case 'select':
      return action.id === state.sel ? state : { ...state, sel: action.id }
    case 'undo':
      return undo(state)
    case 'redo':
      return redo(state)
    case 'saved':
      return { ...state, saved: action.doc, dirty: !same(state.doc, action.doc) }
  }
}
