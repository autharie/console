import { BLOCK_NAMES, SAMPLE_VARIABLES } from '../data/builder-constants'
import type { MailNode } from '../types'

const VARIABLE = /\{\{\s*([\w.]+)\s*\}\}/g

export const substitute = (value: string) =>
  value.replace(VARIABLE, (match, key: string) => SAMPLE_VARIABLES[key] ?? match)

export const TEXT_TAGS: ReadonlySet<string> = new Set([
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'a',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'code',
  'pre',
  'span',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'td',
  'th',
])

const CELL_ATTRIBUTES = ['colspan', 'rowspan', 'align', 'valign', 'width']

export const TAG_ATTRIBUTES: Readonly<Record<string, readonly string[]>> = {
  a: ['href', 'target'],
  table: ['width', 'align', 'border', 'cellpadding', 'cellspacing'],
  td: CELL_ATTRIBUTES,
  th: CELL_ATTRIBUTES,
}

export const STYLE_PROPERTIES: ReadonlySet<string> = new Set([
  'color',
  'font-size',
  'font-weight',
  'font-style',
  'font-family',
  'text-align',
  'line-height',
  'text-decoration',
])

export const URL_SCHEMES: ReadonlySet<string> = new Set(['http', 'https', 'mailto', 'tel'])

const FORBIDDEN_STYLE_FRAGMENTS = [
  'url(',
  'expression(',
  '@import',
  'javascript:',
  'behavior',
  'binding',
]
const FORBIDDEN_STYLE_CHARS = /[<>{}\\]/
const SCHEME = /^([a-z][a-z0-9+.-]*):/i
const DROPPED_WITH_CONTENT = new Set(['script', 'style'])
const BLOCK_PARENTS = new Set(['P', 'DIV'])

export function isKeptHref(value: string) {
  const compact = Array.from(value)
    .filter((char) => (char.codePointAt(0) ?? 0) > 0x20)
    .join('')
  if (!compact) return false
  const scheme = SCHEME.exec(compact)?.[1]
  return scheme === undefined || URL_SCHEMES.has(scheme.toLowerCase())
}

function forbiddenStyle(value: string) {
  const compact = Array.from(value)
    .filter((char) => !/\s/.test(char))
    .join('')
    .toLowerCase()
  return (
    FORBIDDEN_STYLE_FRAGMENTS.some((fragment) => compact.includes(fragment)) ||
    FORBIDDEN_STYLE_CHARS.test(value)
  )
}

export function cleanStyle(style: string) {
  return style
    .split(';')
    .flatMap((declaration) => {
      const separator = declaration.indexOf(':')
      if (separator < 0) return []
      const property = declaration.slice(0, separator).trim().toLowerCase()
      const value = declaration.slice(separator + 1).trim()
      if (!STYLE_PROPERTIES.has(property) || !value || forbiddenStyle(value)) return []
      return [`${property}: ${value}`]
    })
    .join('; ')
}

export function keepAttribute(tag: string, name: string, value: string): string | null {
  if (name === 'style') return cleanStyle(value) || null
  if (!TAG_ATTRIBUTES[tag]?.includes(name)) return null
  if (name === 'href') return isKeptHref(value) ? value : null
  return value
}

function cleanAttributes(element: Element, tag: string) {
  for (const attribute of Array.from(element.attributes)) {
    const name = attribute.name.toLowerCase()
    const kept = keepAttribute(tag, name, attribute.value)
    if (kept === null) element.removeAttribute(attribute.name)
    else if (kept !== attribute.value) element.setAttribute(attribute.name, kept)
  }
  if (tag === 'a' && element.hasAttribute('target')) {
    element.setAttribute('rel', 'noopener noreferrer')
  }
}

function paragraphFrom(div: Element) {
  const paragraph = document.createElement('p')
  const style = div.getAttribute('style')
  if (style !== null) paragraph.setAttribute('style', style)
  paragraph.append(...Array.from(div.childNodes))
  div.replaceWith(paragraph)
  return paragraph
}

function sanitiseChildren(parent: Node) {
  for (const child of Array.from(parent.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) continue
    if (!(child.nodeType === Node.ELEMENT_NODE && child instanceof Element)) {
      child.remove()
      continue
    }
    const tag = child.tagName.toLowerCase()
    if (DROPPED_WITH_CONTENT.has(tag)) {
      child.remove()
      continue
    }
    if (tag === 'div' && !(parent instanceof Element && BLOCK_PARENTS.has(parent.tagName))) {
      const paragraph = paragraphFrom(child)
      cleanAttributes(paragraph, 'p')
      sanitiseChildren(paragraph)
      continue
    }
    sanitiseChildren(child)
    if (TEXT_TAGS.has(tag)) cleanAttributes(child, tag)
    else child.replaceWith(...Array.from(child.childNodes))
  }
}

export function sanitiseHtml(html: string) {
  const template = document.createElement('template')
  template.innerHTML = html
  sanitiseChildren(template.content)
  return template.innerHTML
}

export const blockName = (node: MailNode) =>
  node.type === 'foreign' ? (node.raw?.type ?? BLOCK_NAMES.foreign) : BLOCK_NAMES[node.type]

export function nodeLabel(node: MailNode) {
  if (node.type === 'text') {
    const plain = (node.html ?? '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    return plain ? plain.slice(0, 30) : 'Text'
  }
  if (node.type === 'button') return `Button · ${node.p.label ?? ''}`
  return blockName(node)
}
