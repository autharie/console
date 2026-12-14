import { useEffect, useRef, useState } from 'react'

import { CONTENT_BLOCKS, LAYOUT_BLOCKS, READY_SECTIONS } from '../../data/builder-constants'
import { computeDrop } from '../../editor/drop'
import { nodeLabel } from '../../model/text'
import { findNode } from '../../model/tree'
import type { DragSource, DropTarget, MailDoc, NewKind, Rect } from '../../types'
import type { GhostState } from '../ui/drag-layer'

const THRESHOLD = 6
const SCROLL_EDGE = 50
const SCROLL_STEP = 14

type Session = {
  source: DragSource
  x: number
  y: number
  active: boolean
  drop: DropTarget | null
}

type Latest = {
  enabled: boolean
  doc: MailDoc
  getScroller: () => HTMLElement | null
  onDrop: (source: DragSource, target: DropTarget) => void
}

const NEW_KINDS: ReadonlyArray<NewKind> = [
  ...LAYOUT_BLOCKS,
  ...CONTENT_BLOCKS,
  ...READY_SECTIONS.map((section) => `sec:${section.key}` as const),
]

function sourceFrom(target: EventTarget | null, doc: MailDoc): DragSource | null {
  if (!(target instanceof Element)) return null
  const library = target.closest<HTMLElement>('[data-drag-new]')
  if (library) {
    const kind = NEW_KINDS.find((candidate) => candidate === library.dataset.dragNew)
    return kind ? { mode: 'new', kind, label: library.dataset.label ?? '' } : null
  }
  const grip = target.closest<HTMLElement>('[data-grip]')
  const row = target.closest<HTMLElement>('[data-drag-move]')
  const id = grip?.dataset.grip ?? row?.dataset.dragMove
  return id && findNode(doc.root, id) ? { mode: 'move', id } : null
}

function swallowNextClick() {
  const stop = (event: Event) => {
    event.stopPropagation()
    event.preventDefault()
  }
  window.addEventListener('click', stop, true)
  setTimeout(() => window.removeEventListener('click', stop, true), 0)
}

export function useBuilderDrag(latest: Latest) {
  const latestRef = useRef(latest)
  const session = useRef<Session | null>(null)
  const [ghost, setGhost] = useState<GhostState | null>(null)
  const [indicator, setIndicator] = useState<Rect | null>(null)

  useEffect(() => {
    latestRef.current = latest
  })

  useEffect(() => {
    const finish = (commit: boolean) => {
      const current = session.current
      session.current = null
      if (!current) return
      setGhost(null)
      setIndicator(null)
      if (!current.active) return
      swallowNextClick()
      if (commit && current.drop) latestRef.current.onDrop(current.source, current.drop)
    }

    const label = (source: DragSource) => {
      if (source.mode === 'new') return source.label
      const found = findNode(latestRef.current.doc.root, source.id)
      return found ? nodeLabel(found.node) : ''
    }

    const autoScroll = (event: PointerEvent) => {
      const scroller = latestRef.current.getScroller()
      if (!scroller) return
      const rect = scroller.getBoundingClientRect()
      if (event.clientY < rect.top + SCROLL_EDGE) scroller.scrollTop -= SCROLL_STEP
      else if (event.clientY > rect.bottom - SCROLL_EDGE) scroller.scrollTop += SCROLL_STEP
    }

    const onDown = (event: PointerEvent) => {
      const { enabled, doc } = latestRef.current
      if (!enabled || event.button) return
      const source = sourceFrom(event.target, doc)
      if (source) {
        session.current = { source, x: event.clientX, y: event.clientY, active: false, drop: null }
      }
    }

    const onMove = (event: PointerEvent) => {
      const current = session.current
      if (!current) return
      if (!current.active) {
        const moved = Math.hypot(event.clientX - current.x, event.clientY - current.y)
        if (moved < THRESHOLD) return
        current.active = true
      }
      autoScroll(event)
      current.drop = computeDrop(
        current.source,
        latestRef.current.doc,
        event.clientX,
        event.clientY
      )
      setGhost({ label: label(current.source), x: event.clientX, y: event.clientY })
      setIndicator(current.drop?.indicator ?? null)
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !session.current?.active) return
      event.stopPropagation()
      finish(false)
    }

    const onUp = () => finish(true)
    const onCancel = () => finish(false)

    document.addEventListener('pointerdown', onDown)
    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerup', onUp)
    document.addEventListener('pointercancel', onCancel)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerup', onUp)
      document.removeEventListener('pointercancel', onCancel)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [])

  return { ghost, indicator }
}
