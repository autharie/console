import type { PageDoc } from '../types'

export type HistoryState = {
  doc: PageDoc
  snap: string
  past: string[]
  future: string[]
  key: string | null
  at: number
  dirty: boolean
}

export type HistoryAction =
  | { type: 'commit'; update: (doc: PageDoc) => PageDoc; key: string; now: number }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'saved'; snap: string }
  | { type: 'load'; doc: PageDoc }

export const COALESCE_MS = 900
export const HISTORY_LIMIT = 100

export const initialHistory = (doc: PageDoc): HistoryState => ({
  doc,
  snap: JSON.stringify(doc),
  past: [],
  future: [],
  key: null,
  at: 0,
  dirty: false,
})

function commit(state: HistoryState, update: (doc: PageDoc) => PageDoc, key: string, now: number) {
  const fresh = key !== state.key || now - state.at > COALESCE_MS
  const doc = update(state.doc)
  return {
    ...state,
    doc,
    snap: JSON.stringify(doc),
    past: fresh ? [...state.past, state.snap].slice(-HISTORY_LIMIT) : state.past,
    future: fresh ? [] : state.future,
    key,
    at: now,
    dirty: true,
  }
}

function undo(state: HistoryState): HistoryState {
  const snap = state.past[state.past.length - 1]
  if (snap === undefined) return state
  return {
    ...state,
    doc: JSON.parse(snap) as PageDoc,
    snap,
    past: state.past.slice(0, -1),
    future: [...state.future, state.snap],
    key: null,
    dirty: true,
  }
}

function redo(state: HistoryState): HistoryState {
  const snap = state.future[state.future.length - 1]
  if (snap === undefined) return state
  return {
    ...state,
    doc: JSON.parse(snap) as PageDoc,
    snap,
    past: [...state.past, state.snap],
    future: state.future.slice(0, -1),
    key: null,
    dirty: true,
  }
}

export function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  switch (action.type) {
    case 'commit':
      return commit(state, action.update, action.key, action.now)
    case 'undo':
      return undo(state)
    case 'redo':
      return redo(state)
    case 'load':
      return initialHistory(action.doc)
    case 'saved':
      return state.snap === action.snap ? { ...state, dirty: false } : state
  }
}
