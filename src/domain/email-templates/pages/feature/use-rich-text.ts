import { useCallback, useEffect, useRef } from 'react'

import { toast } from '@/components/mockup/layer'

import { isKeptHref } from '../../model/text'
import type { FormatCommand } from '../ui/builder-right'

const EDITABLE = '[data-rich-text][contenteditable]'

function restoreFocus(range: Range | null): HTMLElement | null {
  const element = document.querySelector<HTMLElement>(EDITABLE)
  if (!element) return null
  if (document.activeElement !== element) {
    element.focus()
    const selection = getSelection()
    if (range && selection) {
      selection.removeAllRanges()
      selection.addRange(range)
    }
  }
  return element
}

export function useRichText() {
  const range = useRef<Range | null>(null)

  useEffect(() => {
    const remember = () => {
      const selection = getSelection()
      const element = document.querySelector(EDITABLE)
      if (!selection?.rangeCount || !element) return
      const current = selection.getRangeAt(0)
      if (element.contains(current.commonAncestorContainer)) range.current = current.cloneRange()
    }
    const keepSelection = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('[data-keep-selection]')) {
        event.preventDefault()
      }
    }
    document.addEventListener('selectionchange', remember)
    document.addEventListener('mousedown', keepSelection)
    return () => {
      document.removeEventListener('selectionchange', remember)
      document.removeEventListener('mousedown', keepSelection)
    }
  }, [])

  const insertVariable = useCallback((name: string) => {
    const element = restoreFocus(range.current)
    if (!element) {
      void navigator.clipboard?.writeText(`{{${name}}}`).catch(() => undefined)
      toast(`Copied {{${name}}}. Select a text block to insert it.`)
      return
    }
    document.execCommand('insertText', false, `{{${name}}}`)
  }, [])

  const format = useCallback((command: FormatCommand) => {
    if (restoreFocus(range.current)) document.execCommand(command)
  }, [])

  const link = useCallback((url: string) => {
    if (!restoreFocus(range.current)) return
    if (!url) {
      toast('Enter a link first')
      return
    }
    if (!isKeptHref(url.trim())) {
      toast('Links must start with http, https, mailto or tel, or be a relative path')
      return
    }
    if (!range.current || range.current.collapsed) {
      toast('Select some words first')
      return
    }
    document.execCommand('createLink', false, url.trim())
  }, [])

  return { insertVariable, format, link }
}
