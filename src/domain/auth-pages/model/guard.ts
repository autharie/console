import type { BlockNode, PageDoc } from '../types'

export const MAX_NODES = 400
export const MAX_DEPTH = 12
const MAX_PROPS = 40
const MAX_CONTENT = 2000
const MAX_TEXT = 500
const MAX_LIST = 50
const MAX_ITEM = 200
const ID = /^[A-Za-z0-9_-]{1,64}$/
const hasControl = (value: string): boolean =>
  [...value].some((ch) => {
    const code = ch.charCodeAt(0)
    return (code < 32 && code !== 10 && code !== 9) || code === 127
  })
const LINK_KEYS = ['href', 'src']

export const isSafeLink = (value: string): boolean =>
  value.startsWith('https://') || (value.startsWith('/') && !value.startsWith('//'))

function checkProp(key: string, value: unknown, at: string): string | null {
  if (typeof value === 'string') {
    if (value.length > MAX_TEXT) return `${at} is longer than ${MAX_TEXT} characters`
    if (LINK_KEYS.includes(key) && !isSafeLink(value)) {
      return `${at} is not an https URL or a path`
    }
    return null
  }
  if (typeof value === 'number') return Number.isFinite(value) ? null : `${at} is not finite`
  if (Array.isArray(value)) {
    if (value.length > MAX_LIST) return `${at} has more than ${MAX_LIST} items`
    const bad = value.findIndex((item) => typeof item !== 'string' || item.length > MAX_ITEM)
    return bad >= 0 ? `${at}[${bad}] is not a string of at most ${MAX_ITEM} characters` : null
  }
  return `${at} is not a string, a number or a list of strings`
}

function checkNode(
  node: BlockNode,
  at: string,
  depth: number,
  seen: Set<string>,
  count: { n: number }
): string | null {
  count.n += 1
  if (count.n > MAX_NODES) return `The page has more than ${MAX_NODES} blocks`
  if (depth > MAX_DEPTH) return `${at} is nested deeper than ${MAX_DEPTH} levels`
  if (!ID.test(node.id)) return `${at}.id is not 1 to 64 letters, digits, - or _`
  if (seen.has(node.id)) return `${at}.id is used twice`
  seen.add(node.id)
  if (node.content !== undefined) {
    if (node.content.length > MAX_CONTENT) {
      return `${at}.content is longer than ${MAX_CONTENT} characters`
    }
    if (hasControl(node.content)) return `${at}.content has a control character`
  }
  const props = Object.entries(node.p)
  if (props.length > MAX_PROPS) return `${at}.p has more than ${MAX_PROPS} keys`
  for (const [key, value] of props) {
    const problem = checkProp(key, value, `${at}.p.${key}`)
    if (problem) return problem
  }
  for (const [index, child] of (node.c ?? []).entries()) {
    const problem = checkNode(child, `${at}.c[${index}]`, depth + 1, seen, count)
    if (problem) return problem
  }
  return null
}

export function checkDocument(doc: PageDoc): string | null {
  const seen = new Set<string>()
  const count = { n: 0 }
  for (const [index, node] of doc.tree.entries()) {
    const problem = checkNode(node, `tree[${index}]`, 1, seen, count)
    if (problem) return problem
  }
  return null
}
