import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'

import type { BlockType, DropTarget } from '../../types'
import { computeDrop } from './drop-target'

export type DragSource = { type: BlockType; label: string; id?: string }

export type DragView = {
  label: string
  x: number
  y: number
  indicator: DropTarget['indicator'] | null
}

type Session = {
  source: DragSource
  startX: number
  startY: number
  active: boolean
  drop: DropTarget | null
}

const THRESHOLD = 6
const EDGE = 50
const SCROLL_STEP = 14

type Options = {
  scroller: { current: HTMLElement | null }
  onDrop: (source: DragSource, drop: DropTarget) => void
}

export function useBlockDrag({ scroller, onDrop }: Options) {
  const [view, setView] = useState<DragView | null>(null)
  const session = useRef<Session | null>(null)
  const clickBlocked = useRef(false)
  const cleanup = useRef<(() => void) | null>(null)
  const dropRef = useRef(onDrop)

  useEffect(() => {
    dropRef.current = onDrop
  }, [onDrop])

  const finish = useCallback((commit: boolean) => {
    const current = session.current
    cleanup.current?.()
    cleanup.current = null
    session.current = null
    setView(null)
    if (!current?.active) return
    clickBlocked.current = true
    setTimeout(() => {
      clickBlocked.current = false
    }, 0)
    if (commit && current.drop) dropRef.current(current.source, current.drop)
  }, [])

  const autoScroll = (y: number) => {
    const el = scroller.current
    if (!el) return
    const r = el.getBoundingClientRect()
    if (y < r.top + EDGE) el.scrollBy({ top: -SCROLL_STEP })
    else if (y > r.bottom - EDGE) el.scrollBy({ top: SCROLL_STEP })
  }

  const begin = (source: DragSource, event: ReactPointerEvent) => {
    if (event.button !== 0) return
    session.current = {
      source,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      drop: null,
    }
    const move = (e: PointerEvent) => {
      const current = session.current
      if (!current) return
      if (!current.active) {
        if (Math.hypot(e.clientX - current.startX, e.clientY - current.startY) < THRESHOLD) return
        current.active = true
      }
      autoScroll(e.clientY)
      current.drop = computeDrop(
        current.source.type,
        current.source.id ?? null,
        e.clientX,
        e.clientY
      )
      setView({
        label: current.source.label,
        x: e.clientX,
        y: e.clientY,
        indicator: current.drop?.indicator ?? null,
      })
    }
    const up = () => finish(true)
    const cancel = () => finish(false)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && session.current?.active) finish(false)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key)
    cleanup.current = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key)
    }
  }

  useEffect(
    () => () => {
      cleanup.current?.()
    },
    []
  )

  const consumeClick = () => clickBlocked.current

  return { view, begin, consumeClick }
}
