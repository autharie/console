import { BLOCK_LIBRARY, CONTAINER_TYPES, defOf, isBlockType } from '../data/blocks'
import { REQUIRED_BLOCKS } from '../data/page-types'
import type { BlockNode, BlockType, NodeType, PageTypeId } from '../types'

export const ROOT = 'root'

export type Found = { node: BlockNode; parent: BlockNode | null; list: BlockNode[]; index: number }

export function findNode(
  tree: BlockNode[],
  id: string,
  parent: BlockNode | null = null
): Found | null {
  for (let index = 0; index < tree.length; index++) {
    const node = tree[index]
    if (node.id === id) return { node, parent, list: tree, index }
    if (node.c) {
      const inner = findNode(node.c, id, node)
      if (inner) return inner
    }
  }
  return null
}

export function pathTo(tree: BlockNode[], id: string, trail: string[] = []): string[] | null {
  for (const node of tree) {
    if (node.id === id) return [...trail, id]
    if (node.c) {
      const inner = pathTo(node.c, id, [...trail, node.id])
      if (inner) return inner
    }
  }
  return null
}

const isCardPart = (type: string) =>
  type === 'card-header' || type === 'card-content' || type === 'card-footer'

export function accepts(containerType: string, blockType: NodeType): boolean {
  if (isCardPart(blockType)) return containerType === 'card'
  if (blockType === 'card') return containerType === ROOT || containerType === 'container'
  return containerType === ROOT || containerType === 'container' || isCardPart(containerType)
}

export function mapNode(
  tree: BlockNode[],
  id: string,
  change: (node: BlockNode) => BlockNode
): BlockNode[] {
  return tree.map((node) => {
    if (node.id === id) return change(node)
    return node.c ? { ...node, c: mapNode(node.c, id, change) } : node
  })
}

export function removeNode(tree: BlockNode[], id: string): BlockNode[] {
  return tree
    .filter((node) => node.id !== id)
    .map((node) => (node.c ? { ...node, c: removeNode(node.c, id) } : node))
}

const spliceIn = (list: BlockNode[], index: number, node: BlockNode): BlockNode[] => [
  ...list.slice(0, index),
  node,
  ...list.slice(index),
]

export function insertAt(
  tree: BlockNode[],
  parentId: string,
  index: number,
  node: BlockNode
): BlockNode[] {
  if (parentId === ROOT || !parentId) return spliceIn(tree, index, node)
  return mapNode(tree, parentId, (parent) => ({
    ...parent,
    c: spliceIn(parent.c ?? [], index, node),
  }))
}

export function swapSiblings(tree: BlockNode[], id: string, delta: number): BlockNode[] {
  const found = findNode(tree, id)
  if (!found) return tree
  const target = found.index + delta
  if (target < 0 || target >= found.list.length) return tree
  const reorder = (list: BlockNode[]) => {
    const next = [...list]
    ;[next[found.index], next[target]] = [next[target], next[found.index]]
    return next
  }
  return found.parent
    ? mapNode(tree, found.parent.id, (parent) => ({ ...parent, c: reorder(parent.c ?? []) }))
    : reorder(tree)
}

export function firstOfType(tree: BlockNode[], type: BlockType): BlockNode | null {
  for (const node of tree) {
    if (node.type === type) return node
    const inner = node.c ? firstOfType(node.c, type) : null
    if (inner) return inner
  }
  return null
}

export type InsertionPoint = { parentId: string; index: number }

export function insertionPoint(
  tree: BlockNode[],
  selectedId: string | null,
  type: BlockType
): InsertionPoint {
  const atRoot = { parentId: ROOT, index: tree.length }
  const path = selectedId ? pathTo(tree, selectedId) : null
  const selected = selectedId ? findNode(tree, selectedId) : null
  if (path && selected) {
    if (selected.node.c && accepts(selected.node.type, type)) {
      return { parentId: selected.node.id, index: selected.node.c.length }
    }
    for (let k = path.length - 2; k >= -1; k--) {
      const container = k < 0 ? null : findNode(tree, path[k])?.node
      if (!container || accepts(container.type, type)) {
        const child = findNode(tree, path[k + 1])
        return { parentId: container ? container.id : ROOT, index: (child?.index ?? 0) + 1 }
      }
    }
    return atRoot
  }
  if (type !== 'card' && !type.startsWith('card-')) {
    const content = firstOfType(tree, 'card-content')
    if (content) return { parentId: content.id, index: content.c?.length ?? 0 }
  }
  return atRoot
}

const FERRISKEY_CHILD_RENDERING: ReadonlySet<string> = new Set([
  'container',
  'flex',
  'grid',
  'div',
  'card',
  'card-header',
  'card-content',
  'card-footer',
])

function rawHas(raw: unknown, wanted: ReadonlyArray<string>): boolean {
  if (Array.isArray(raw)) return raw.some((item) => rawHas(item, wanted))
  if (typeof raw !== 'object' || raw === null) return false
  const { type, children } = raw as { type?: unknown; children?: unknown }
  if (typeof type === 'string' && wanted.includes(type)) return true
  const renders = typeof type !== 'string' || FERRISKEY_CHILD_RENDERING.has(type)
  return renders && rawHas(children, wanted)
}

export function hasBlock(tree: BlockNode[], spec: string): boolean {
  const wanted = spec.split('|')
  const walk = (list: BlockNode[]): boolean =>
    list.some((n) => {
      if (n.type === 'foreign') return rawHas(n.raw, wanted)
      if (wanted.includes(n.type)) return true
      return CONTAINER_TYPES.has(n.type) && n.c ? walk(n.c) : false
    })
  return walk(tree)
}

export const missingBlocks = (type: PageTypeId, tree: BlockNode[]): string[] =>
  REQUIRED_BLOCKS[type].filter((spec) => !hasBlock(tree, spec))

export const specLabel = (spec: string): string =>
  spec
    .split('|')
    .map((t) => (isBlockType(t) ? BLOCK_LIBRARY[t].label : t))
    .join(' or ')

const foreignName = (raw: unknown): string => {
  const type = (raw as { type?: unknown } | null)?.type
  return typeof type === 'string' ? type : 'unknown'
}

export const typeLabel = (node: BlockNode): string =>
  node.type === 'foreign' ? foreignName(node.raw) : defOf(node.type).label

export function blockLabel(node: BlockNode): string {
  if (node.type === 'foreign') return foreignName(node.raw)
  const def = defOf(node.type)
  if (node.type === 'heading' || node.type === 'text') {
    return (node.content ?? '').slice(0, 28) || def.label
  }
  const withContent = node.type === 'button' || node.type === 'submit_button'
  return def.label + (withContent && node.content ? ` · ${node.content}` : '')
}
