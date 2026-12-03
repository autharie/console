import {
  THEME_FIELD_KEYS,
  pickThemeFields,
  type ThemeFields,
} from '@/domain/auth-pages/adapters/theme'
import { DEFAULT_THEME } from '@/domain/auth-pages/data/theme'
import type { AuthPagesState, AuthTheme, PageDoc, PageTypeId } from '@/domain/auth-pages/types'

import { respond } from './respond'

const db: AuthPagesState = { theme: { ...DEFAULT_THEME }, docs: {}, live: 'draft' }

const markChanged = () => {
  if (db.live === 'live') db.live = 'changed'
}

export const getAuthPages = () => respond(db)

export function patchTheme(patch: Partial<AuthTheme>) {
  db.theme = { ...db.theme, ...patch }
  markChanged()
  return respond(db)
}

export function savePage(type: PageTypeId, doc: PageDoc) {
  db.docs[type] = structuredClone(doc)
  markChanged()
  return respond(db)
}

export function publishTheme() {
  db.live = 'live'
  return respond(db)
}

const drafts = new Map<string, Partial<ThemeFields>>()

export const getDraft = (key: string): Partial<ThemeFields> => drafts.get(key) ?? {}

export const getLocal = () => respond({ theme: db.theme, docs: db.docs })

export function patchDraft(key: string, patch: Partial<AuthTheme>) {
  const { font, mode } = patch
  if (font !== undefined) db.theme.font = font
  if (mode !== undefined) db.theme.mode = mode
  drafts.set(key, { ...getDraft(key), ...pickThemeFields(patch) })
  return respond(null)
}

export function clearDraft(key: string, keys: ReadonlyArray<keyof ThemeFields> = THEME_FIELD_KEYS) {
  const rest = { ...getDraft(key) }
  for (const field of keys) delete rest[field]
  drafts.set(key, rest)
}
