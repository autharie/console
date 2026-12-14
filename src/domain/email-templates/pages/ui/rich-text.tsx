import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'

type RichTextProps = {
  html: string
  editable: boolean
  style: CSSProperties
  onChange: (html: string) => void
  sanitise: (html: string) => string
}

export function RichText({ html, editable, style, onChange, sanitise }: RichTextProps) {
  const ref = useRef<HTMLDivElement>(null)
  const emitted = useRef<string | null>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element || html === emitted.current) return
    emitted.current = null
    if (element.innerHTML !== html) element.innerHTML = html
  }, [html])

  useEffect(() => {
    if (editable) document.execCommand('defaultParagraphSeparator', false, 'p')
  }, [editable])

  return (
    <div
      ref={ref}
      data-rich-text
      contentEditable={editable ? 'true' : undefined}
      suppressContentEditableWarning
      spellCheck={editable ? false : undefined}
      className='wrap-anywhere outline-none data-[editable]:cursor-text [&_a]:text-inherit [&_a]:underline'
      data-editable={editable ? '' : undefined}
      style={style}
      onInput={(event) => {
        const cleaned = sanitise(event.currentTarget.innerHTML)
        emitted.current = cleaned
        onChange(cleaned)
      }}
      onPaste={(event) => {
        event.preventDefault()
        document.execCommand('insertText', false, event.clipboardData.getData('text/plain'))
      }}
    />
  )
}
