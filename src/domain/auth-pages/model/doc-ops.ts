import { consumedKeys } from '../adapters/ferriskey-tree'
import type { BlockNode, BlockType, NodeExtras, PageDoc, PropKey, PropValue } from '../types'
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

function withoutExtraProps(node: BlockNode, keys: string[]): BlockNode {
  const props = node.x?.props
  if (!node.x || !props || !keys.some((key) => key in props)) return node
  const rest = Object.fromEntries(Object.entries(props).filter(([key]) => !keys.includes(key)))
  const extras: NodeExtras = { ...node.x }
  if (Object.keys(rest).length) extras.props = rest
  else delete extras.props
  const next = { ...node }
  if (Object.keys(extras).length) next.x = extras
  else delete next.x
  return next
}

export const setContent = (doc: PageDoc, id: string, content: string): PageDoc => ({
  ...doc,
  tree: mapNode(doc.tree, id, (n) =>
    withoutExtraProps({ ...n, content }, consumedKeys(n.type, 'content'))
  ),
})

export const setProp = (doc: PageDoc, id: string, key: PropKey, value: PropValue): PageDoc => ({
  ...doc,
  tree: mapNode(doc.tree, id, (n) =>
    withoutExtraProps(
      { ...n, p: Object.assign({}, n.p, { [key]: value }) },
      consumedKeys(n.type, key)
    )
  ),
})

export const setPropOrClear = (
  doc: PageDoc,
  id: string,
  key: PropKey,
  value: PropValue
): PageDoc => {
  if (value !== '') return setProp(doc, id, key, value)
  return {
    ...doc,
    tree: mapNode(doc.tree, id, (n) => {
      const rest = { ...n.p }
      delete rest[key]
      return withoutExtraProps({ ...n, p: rest }, consumedKeys(n.type, key))
    }),
  }
}
