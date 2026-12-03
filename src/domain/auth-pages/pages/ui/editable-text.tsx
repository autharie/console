import {
  createElement,
  useEffect,
  useLayoutEffect,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
} from 'react'

type EditableTextProps = {
  as: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'div'
  value: string
  editable: boolean
  className?: string
  style?: CSSProperties
  caretPoint?: RefObject<{ x: number; y: number } | null>
  onChange?: (value: string) => void
}

function placeCaret(el: HTMLElement, point: { x: number; y: number } | null) {
  let range = point ? document.caretRangeFromPoint(point.x, point.y) : null
  if (!range || !el.contains(range.startContainer)) {
    range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
  }
  const selection = window.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
}

function syncText(el: HTMLElement, value: string) {
  if (el.textContent !== value) el.textContent = value
}

const pastePlain = (event: ClipboardEvent<HTMLElement>) => {
  event.preventDefault()
  const text = event.clipboardData.getData('text/plain').replace(/\s+/g, ' ')
  const selection = window.getSelection()
  if (!selection?.rangeCount) return
  const range = selection.getRangeAt(0)
  range.deleteContents()
  range.insertNode(document.createTextNode(text))
  range.collapse(false)
  event.currentTarget.dispatchEvent(new Event('input', { bubbles: true }))
}

export function EditableText({
  as,
  value,
  editable,
  className,
  style,
  caretPoint,
  onChange,
}: EditableTextProps) {
  const [element, setElement] = useState<HTMLElement | null>(null)

  useLayoutEffect(() => {
    if (element) syncText(element, value)
  }, [element, value])

  useEffect(() => {
    if (!editable || !element) return
    element.focus()
    placeCaret(element, caretPoint?.current ?? null)
  }, [editable, element, caretPoint])

  return createElement(as, {
    ref: setElement,
    className,
    style,
    spellCheck: false,
    contentEditable: editable,
    suppressContentEditableWarning: true,
    onInput: editable ? () => onChange?.(element?.textContent ?? '') : undefined,
    onPaste: editable ? pastePlain : undefined,
    onKeyDown: editable
      ? (event: KeyboardEvent<HTMLElement>) => {
          if (event.key === 'Enter') event.preventDefault()
        }
      : undefined,
  })
}
