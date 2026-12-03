import {
  createContext,
  useContext,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'

import type { BlockType } from '../../types'

export type EditorBindings = {
  selectedId: string | null
  caretPoint: RefObject<{ x: number; y: number } | null>
  onText: (id: string, text: string) => void
  onMove: (id: string, delta: number) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onGripDown: (id: string, type: BlockType, event: ReactPointerEvent) => void
}

export const EditorContext = createContext<EditorBindings | null>(null)

export const useEditor = () => useContext(EditorContext)
