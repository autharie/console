import type { BlockNode, BlockType, PageDoc, PropKey, PropValue, VerticalAlign } from '../types'
import { insertAt, insertionPoint, mapNode, removeNode, swapSiblings, findNode } from './tree'

export const appendNodes = (doc: PageDoc, nodes: BlockNode[]): PageDoc => ({
  ...doc,
  tree: [...doc.tree, ...nodes],
})

export function addNode(
  doc: PageDoc,
  selectedId: string | null,
  type: BlockType,
  node: BlockNode
): PageDoc {
  const point = insertionPoint(doc.tree, selectedId, type)
  return { ...doc, tree: insertAt(doc.tree, point.parentId, point.index, node) }
}

export const moveBy = (doc: PageDoc, id: string, delta: number): PageDoc => ({
  ...doc,
  tree: swapSiblings(doc.tree, id, delta),
})

export function duplicate(doc: PageDoc, id: string, copy: BlockNode): PageDoc {
  const found = findNode(doc.tree, id)
  if (!found) return doc
  const parentId = found.parent ? found.parent.id : 'root'
  return { ...doc, tree: insertAt(doc.tree, parentId, found.index + 1, copy) }
}

export const deleteNode = (doc: PageDoc, id: string): PageDoc => ({
  ...doc,
  tree: removeNode(doc.tree, id),
})

export function dropNode(
  doc: PageDoc,
  node: BlockNode,
  moveId: string | null,
  parentId: string,
  index: number
): PageDoc {
  const base = moveId ? removeNode(doc.tree, moveId) : doc.tree
  return { ...doc, tree: insertAt(base, parentId, index, node) }
}

export const setContent = (doc: PageDoc, id: string, content: string): PageDoc => ({
  ...doc,
  tree: mapNode(doc.tree, id, (n) => ({ ...n, content })),
})

export const setProp = (doc: PageDoc, id: string, key: PropKey, value: PropValue): PageDoc => ({
  ...doc,
  tree: mapNode(doc.tree, id, (n) => ({ ...n, p: Object.assign({}, n.p, { [key]: value }) })),
})

const CLEARABLE: ReadonlyArray<PropKey> = ['href', 'src']

export const setPropOrClear = (
  doc: PageDoc,
  id: string,
  key: PropKey,
  value: PropValue
): PageDoc => {
  if (value !== '' || !CLEARABLE.includes(key)) return setProp(doc, id, key, value)
  return {
    ...doc,
    tree: mapNode(doc.tree, id, (n) => {
      const rest = { ...n.p }
      delete rest[key]
      return { ...n, p: rest }
    }),
  }
}

export const setVerticalAlign = (doc: PageDoc, va: VerticalAlign): PageDoc => ({ ...doc, va })

export function toggleProvider(
  doc: PageDoc,
  id: string,
  provider: string,
  order: string[]
): PageDoc {
  const current = findNode(doc.tree, id)?.node.p.list ?? []
  const next = order.filter((name) =>
    name === provider ? !current.includes(name) : current.includes(name)
  )
  return setProp(doc, id, 'list', next)
}
