import type { Schemas } from '@/api/api.client'

import type { GeneralSettings } from '../types'
import { windowSelect } from './upgrade'

export const generalOf = (
  view: Schemas.DeploymentView,
  description: string,
  window?: string | null
): GeneralSettings => ({
  name: view.name,
  description,
  window: window ?? windowSelect(view.maintenance_window),
})

export type GeneralChange = {
  name: string | null
  window: string | null
  description: string | null
}

export function generalChange(saved: GeneralSettings, draft: GeneralSettings): GeneralChange {
  return {
    name: draft.name !== saved.name ? draft.name : null,
    window: draft.window !== saved.window ? draft.window : null,
    description: draft.description !== saved.description ? draft.description : null,
  }
}
