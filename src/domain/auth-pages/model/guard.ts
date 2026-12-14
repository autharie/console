import { toFerriskey, type FerriskeyNode } from '../adapters/ferriskey-tree'
import type { BlockNode, PageDoc } from '../types'

export const MAX_BYTES = 128 * 1024

const ID = /^[A-Za-z0-9_-]{1,64}$/
const PLAIN_CSS = /^[A-Za-z0-9 #%(),.+*/_-]*$/
const BREAKPOINTS = ['sm', 'md', 'lg', 'xl']
const LINK_KEYS = ['href', 'src'] as const
const SCHEME = /^([a-z][a-z0-9+.-]*):/i
const LINK_SCHEMES = ['http', 'https', 'mailto', 'tel']

export const STYLE_PROPS: ReadonlyArray<string> = [
  'align',
  'alignContent',
  'alignItems',
  'autoFlow',
  'backgroundColor',
  'borderColor',
  'borderRadius',
  'bottom',
  'boxShadow',
  'color',
  'columnGap',
  'direction',
  'display',
  'flexGrow',
  'fontSize',
  'fontWeight',
  'gap',
  'gridDirection',
  'height',
  'justifyContent',
  'justifyItems',
  'left',
  'lineHeight',
  'margin',
  'maxHeight',
  'maxWidth',
  'minHeight',
  'minWidth',
  'order',
  'overflow',
  'padding',
  'position',
  'right',
  'rowGap',
  'templateColumns',
  'templateRows',
  'textAlign',
  'textDecoration',
  'thickness',
  'top',
  'width',
  'wrap',
  'zIndex',
]

export const isSafeLink = (value: string): boolean => {
  const scheme = SCHEME.exec(value.trim())?.[1]
  return scheme === undefined || LINK_SCHEMES.includes(scheme.toLowerCase())
}

const balanced = (value: string): boolean => {
  let depth = 0
  for (const ch of value) {
    if (ch === '(') depth += 1
    if (ch === ')') depth -= 1
    if (depth < 0) return false
  }
  return depth === 0
}

export const isPlainCss = (value: unknown): boolean => {
  if (value === null || typeof value === 'number') return true
  if (typeof value !== 'string') return false
  return PLAIN_CSS.test(value) && !value.includes('/*') && balanced(value)
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function checkProps(props: unknown, at: string): string | null {
  if (!isRecord(props)) return null
  for (const name of STYLE_PROPS) {
    if (name in props && !isPlainCss(props[name])) return `${at}.${name} is not a plain CSS value`
  }
  return null
}

function checkNode(value: unknown, at: string): string | null {
  if (!isRecord(value)) return null
  if ('id' in value && (typeof value.id !== 'string' || !ID.test(value.id))) {
    return `${at}.id is not 1 to 64 letters, digits, - or _`
  }
  const own = checkProps(value.props, `${at}.props`)
  if (own) return own
  if (isRecord(value.breakpoints)) {
    for (const size of BREAKPOINTS) {
      const problem = checkProps(value.breakpoints[size], `${at}.breakpoints.${size}`)
      if (problem) return problem
    }
  }
  if (Array.isArray(value.children)) {
    for (const [index, child] of value.children.entries()) {
      const problem = checkNode(child, `${at}.children[${index}]`)
      if (problem) return problem
    }
  }
  return null
}

export function checkTree(tree: ReadonlyArray<FerriskeyNode>): string | null {
  for (const [index, node] of tree.entries()) {
    const problem = checkNode(node, `tree[${index}]`)
    if (problem) return problem
  }
  const bytes = new TextEncoder().encode(JSON.stringify(tree)).length
  return bytes > MAX_BYTES ? `The page is larger than ${MAX_BYTES / 1024} KiB` : null
}

function checkLinks(nodes: ReadonlyArray<BlockNode>, at: string): string | null {
  for (const [index, node] of nodes.entries()) {
    const here = `${at}[${index}]`
    for (const key of LINK_KEYS) {
      const value = node.p[key]
      if (typeof value === 'string' && !isSafeLink(value)) {
        return `${here}.${key} is not a web, mail or phone link`
      }
    }
    const inner = node.c ? checkLinks(node.c, `${here}.children`) : null
    if (inner) return inner
  }
  return null
}

export const checkDocument = (doc: PageDoc): string | null =>
  checkLinks(doc.tree, 'tree') ?? checkTree(toFerriskey(doc.tree))
