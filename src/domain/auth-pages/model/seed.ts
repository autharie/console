import { PRESETS } from '../data/presets'
import type { BlockNode } from '../types'

const LOGIN_PRESETS = ['sign-in-card', 'or-continue-with']

export const loginPreviewTree = (): BlockNode[] =>
  LOGIN_PRESETS.flatMap((id) => PRESETS.find((p) => p.id === id)?.build() ?? [])
