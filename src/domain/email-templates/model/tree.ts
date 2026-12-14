import { MAX_COLUMNS, NETWORK_KEYS } from '../data/builder-constants'
import type {
  BlockType,
  DropTarget,
  DragSource,
  MailDoc,
  MailNode,
  NetworkKey,
  NodeType,
  PropKey,
  PropValue,
  NewKind,
  SectionPreset,
} from '../types'
import { createNode, reidentify } from './factory'
import { sectionPreset } from './presets'

export type Found = { node: MailNode; parent: MailNode | null; list: MailNode[]; index: number }
export type Edit = { doc: MailDoc; sel?: string | null }
export type EditFailure = { error: string }
export type EditResult = Edit | EditFailure | null

export const isFailure = (result: EditResult): result is EditFailure =>
  result !== null && 'error' in result

export function findNode(
  list: MailNode[],
  id: string,
  parent: MailNode | null = null
): Found | null {
  for (const [index, node] of list.entries()) {
    if (node.id === id) return { node, parent, list, index }
    const inner = node.c ? findNode(node.c, id, node) : null
    if (inner) return inner
  }
  return null
}

export function pathTo(list: MailNode[], id: string, trail: string[] = []): string[] | null {
  for (const node of list) {
    if (node.id === id) return [...trail, id]
    const inner = node.c ? pathTo(node.c, id, [...trail, node.id]) : null
    if (inner) return inner
  }
  return null
}

export const nodeTypeOf = (doc: MailDoc, id: string): NodeType | null =>
  findNode(doc.root, id)?.node.type ?? null

const LEVEL_TYPES: ReadonlyArray<BlockType> = ['section', 'column', 'text']

export function levelTypeOf(doc: MailDoc, id: string): BlockType | null {
  const found = findNode(doc.root, id)
  if (!found) return null
  if (found.node.type !== 'foreign') return found.node.type
  return LEVEL_TYPES[(pathTo(doc.root, id)?.length ?? 1) - 1] ?? 'text'
}

export const acceptsChildren = (doc: MailDoc, id: string) =>
  findNode(doc.root, id)?.node.c !== undefined

const cloneDoc = (doc: MailDoc): MailDoc => structuredClone(doc)

function ensureColumns(root: MailNode[]) {
  for (const section of root) {
    if (section.c && !section.c.length) section.c.push(createNode('column'))
  }
}

function insertNode(root: MailNode[], node: MailNode, parentId: string | null, index: number) {
  const list = parentId ? findNode(root, parentId)?.node.c : root
  list?.splice(index, 0, node)
}

export const isPreset = (kind: NewKind): kind is `sec:${SectionPreset}` => kind.startsWith('sec:')

const presetKey = (kind: `sec:${SectionPreset}`): SectionPreset =>
  kind === 'sec:hdr' ? 'hdr' : kind === 'sec:ftr' ? 'ftr' : kind === 'sec:cta' ? 'cta' : 'two'

function buildNew(kind: NewKind): MailNode {
  if (isPreset(kind)) return sectionPreset(presetKey(kind))
  return createNode(kind)
}

function addSection(next: MailDoc, node: MailNode, path: string[]): Edit {
  const at = path.length
    ? next.root.findIndex((section) => section.id === path[0]) + 1
    : next.root.length
  next.root.splice(at, 0, node)
  return { doc: next, sel: node.id }
}

function addColumn(next: MailDoc, path: string[]): EditResult {
  const first = path[0]
  if (!first) return { error: 'Select a section first' }
  const section = findNode(next.root, first)?.node
  if (!section?.c) return { error: 'Select a section first' }
  if (section.c.length >= MAX_COLUMNS) return { error: 'A section holds up to 3 columns' }
  const node = createNode('column')
  section.c.push(node)
  return { doc: next, sel: node.id }
}

function targetColumn(next: MailDoc, path: string[]): { column: MailNode | null; at: number } {
  const [sectionId, columnId, blockId] = path
  if (columnId) {
    const column = findNode(next.root, columnId)?.node ?? null
    const at = blockId
      ? (column?.c?.findIndex((block) => block.id === blockId) ?? -1) + 1
      : (column?.c?.length ?? 0)
    return { column, at }
  }
  const section = sectionId ? findNode(next.root, sectionId)?.node : next.root.at(-1)
  const column = section?.c?.at(-1) ?? null
  return { column, at: column?.c?.length ?? 0 }
}

export function addNode(doc: MailDoc, sel: string | null, kind: NewKind): EditResult {
  const next = cloneDoc(doc)
  const path = sel ? (pathTo(next.root, sel) ?? []) : []
  if (kind === 'section' || isPreset(kind)) {
    return addSection(next, buildNew(kind), path)
  }
  if (kind === 'column') return addColumn(next, path)
  const node = createNode(kind)
  const { column, at } = targetColumn(next, path)
  if (column?.c) column.c.splice(at, 0, node)
  else {
    const section = createNode('section')
    if (section.c?.[0]) section.c[0].c = [node]
    next.root.push(section)
  }
  return { doc: next, sel: node.id }
}

export function moveBy(doc: MailDoc, id: string, delta: number): EditResult {
  const next = cloneDoc(doc)
  const found = findNode(next.root, id)
  if (!found) return null
  const target = found.index + delta
  const other = found.list[target]
  if (!other) return null
  found.list[target] = found.node
  found.list[found.index] = other
  return { doc: next }
}

export function duplicateNode(doc: MailDoc, id: string): EditResult {
  const next = cloneDoc(doc)
  const found = findNode(next.root, id)
  if (!found) return null
  if (found.node.type === 'column' && found.list.length >= MAX_COLUMNS) {
    return { error: 'A section holds up to 3 columns' }
  }
  const copy: MailNode = structuredClone(found.node)
  reidentify(copy)
  found.list.splice(found.index + 1, 0, copy)
  return { doc: next, sel: copy.id }
}

export function removeNode(doc: MailDoc, id: string): EditResult {
  const next = cloneDoc(doc)
  const found = findNode(next.root, id)
  if (!found) return null
  if (found.node.type === 'column' && found.list.length < 2) {
    return { error: 'A section needs at least one column' }
  }
  found.list.splice(found.index, 1)
  ensureColumns(next.root)
  return { doc: next, sel: null }
}

function canDrop(doc: MailDoc, source: DragSource, target: DropTarget) {
  if (target.wrap || target.parentId === null) return true
  if (!acceptsChildren(doc, target.parentId)) return false
  if (source.mode === 'new') return true
  return !pathTo(doc.root, target.parentId)?.includes(source.id)
}

export function dropNode(doc: MailDoc, source: DragSource, target: DropTarget): EditResult {
  if (!canDrop(doc, source, target)) return null
  const next = cloneDoc(doc)
  let node: MailNode
  if (source.mode === 'new') node = buildNew(source.kind)
  else {
    const found = findNode(next.root, source.id)
    if (!found) return null
    node = found.node
    found.list.splice(found.index, 1)
  }
  if (target.wrap) {
    const section = createNode('section')
    if (section.c?.[0]) section.c[0].c = [node]
    insertNode(next.root, section, null, target.index)
  } else insertNode(next.root, node, target.parentId, target.index)
  ensureColumns(next.root)
  return { doc: next, sel: node.id }
}

export function setProp(doc: MailDoc, id: string, key: PropKey, value: PropValue): EditResult {
  const next = cloneDoc(doc)
  const found = findNode(next.root, id)
  if (!found || found.node.type === 'foreign') return null
  if (value === '' || (key === 'full' && !value)) delete found.node.p[key]
  else found.node.p[key] = value
  return { doc: next }
}

export function setHtml(doc: MailDoc, id: string, html: string): EditResult {
  const next = cloneDoc(doc)
  const found = findNode(next.root, id)
  if (!found || found.node.type !== 'text') return null
  found.node.html = html
  return { doc: next }
}

export function setColumnCount(doc: MailDoc, id: string, count: number): EditResult {
  const next = cloneDoc(doc)
  const section = findNode(next.root, id)?.node
  if (!section?.c) return null
  while (section.c.length < count) section.c.push(createNode('column'))
  while (section.c.length > count) {
    const removed = section.c.pop()
    const last = section.c.at(-1)
    if (removed?.c && last?.c) last.c.push(...removed.c)
  }
  return { doc: next }
}

export function toggleNetwork(doc: MailDoc, id: string, network: NetworkKey): EditResult {
  const next = cloneDoc(doc)
  const node = findNode(next.root, id)?.node
  if (!node) return null
  const current = node.nets ?? []
  const on = current.includes(network)
  if (node.type !== 'social') return null
  node.nets = NETWORK_KEYS.filter((key) => (key === network ? !on : current.includes(key)))
  if (on && node.x?.elements) {
    delete node.x.elements[network]
    if (!Object.keys(node.x.elements).length) delete node.x.elements
    if (!Object.keys(node.x).length) delete node.x
  }
  return { doc: next }
}

export function replaceLayout(doc: MailDoc, preset: MailDoc): MailDoc {
  return { ...cloneDoc(doc), root: structuredClone(preset.root) }
}
