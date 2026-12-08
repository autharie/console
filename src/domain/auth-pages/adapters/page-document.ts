import { BLOCK_TYPES, PAGE_TYPE_IDS } from '../types'
import type { BlockNode, BlockProps, PageDoc, PageTypeId } from '../types'

export type AuthPage = {
  pageType: PageTypeId
  document: PageDoc
  version: number
  updatedAt: string
}

const fail = (field: string): never => {
  throw new Error(`Malformed auth page response: ${field}`)
}

const record = (value: unknown, field: string): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : fail(field)

const text = (value: unknown, field: string): string =>
  typeof value === 'string' ? value : fail(field)

const propOf = (value: unknown, field: string): string | number | string[] => {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
    return value as string[]
  }
  return fail(field)
}

function nodeOf(raw: unknown, field: string): BlockNode {
  const n = record(raw, field)
  const type = BLOCK_TYPES.find((id) => id === n.type) ?? fail(`${field}.type`)
  const props = record(n.p, `${field}.p`)
  const p: Record<string, string | number | string[]> = {}
  for (const [key, value] of Object.entries(props)) p[key] = propOf(value, `${field}.p.${key}`)
  const node: BlockNode = {
    id: text(n.id, `${field}.id`),
    type,
    p: p as BlockProps,
  }
  if (n.content !== undefined && n.content !== null)
    node.content = text(n.content, `${field}.content`)
  if (n.c !== undefined && n.c !== null) node.c = treeOf(n.c, `${field}.c`)
  return node
}

function treeOf(raw: unknown, field: string): BlockNode[] {
  if (!Array.isArray(raw)) return fail(field)
  return raw.map((item, index) => nodeOf(item, `${field}[${index}]`))
}

export function parseAuthPage(raw: unknown): AuthPage {
  const page = record(raw, 'data')
  const pageType = PAGE_TYPE_IDS.find((id) => id === page.page_type) ?? fail('page_type')
  const doc = record(page.document, 'document')
  const va = doc.va === 'center' || doc.va === 'top' ? doc.va : fail('document.va')
  const version = page.version
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) fail('version')
  return {
    pageType,
    document: { va, tree: treeOf(doc.tree, 'document.tree') },
    version: version as number,
    updatedAt: text(page.updated_at, 'updated_at'),
  }
}

export function parseAuthPages(raw: unknown): AuthPage[] {
  const body = record(raw, 'body')
  if (!Array.isArray(body.data)) return fail('data')
  return body.data.map(parseAuthPage)
}

export const parseSavedAuthPage = (raw: unknown): AuthPage =>
  parseAuthPage(record(raw, 'body').data)
