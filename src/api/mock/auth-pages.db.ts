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
