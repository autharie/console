import { MAX_COLUMNS } from '../data/builder-constants'
import { acceptsChildren, isPreset, levelTypeOf } from '../model/tree'
import type { BlockType, DragSource, DropTarget, MailDoc, Rect } from '../types'

const INDICATOR = 3

const roleOf = (element: Element) => (element instanceof HTMLElement ? element.dataset.role : '')
const nidOf = (element: Element) => (element instanceof HTMLElement ? element.dataset.nid : '')

const children = (parent: Element, selector: string, skip: string | null) =>
  Array.from(parent.querySelectorAll(selector)).filter((element) => nidOf(element) !== skip)

const countBefore = (elements: Element[], isBefore: (rect: DOMRect) => boolean) =>
  elements.filter((element) => isBefore(element.getBoundingClientRect())).length

function sourceType(source: DragSource, doc: MailDoc): BlockType | null {
  if (source.mode === 'move') return levelTypeOf(doc, source.id)
  return isPreset(source.kind) ? 'section' : source.kind
}

function rootDrop(mail: Element, skip: string | null, y: number): DropTarget {
  const sections = children(mail, ':scope > [data-role="sec"]', skip)
  const bounds = mail.getBoundingClientRect()
  const index = countBefore(sections, (rect) => y > rect.top + rect.height / 2)
  const first = sections[index]
  const last = sections.at(-1)
  let line = bounds.top + 2
  if (first) line = first.getBoundingClientRect().top
  else if (last) line = last.getBoundingClientRect().bottom
  const indicator: Rect = { x: bounds.left, y: line - 1.5, w: bounds.width, h: INDICATOR }
  return { parentId: null, index, wrap: false, indicator }
}

function columnDrop(section: Element, skip: string | null, x: number): DropTarget | null {
  const columns = children(section, ':scope > [data-role="cols"] > [data-role="col"]', skip)
  if (columns.length >= MAX_COLUMNS) return null
  const index = countBefore(columns, (rect) => x > rect.left + rect.width / 2)
  const bounds = section.getBoundingClientRect()
  const next = columns[index]
  const last = columns.at(-1)
  let line = bounds.left + 8
  if (next) line = next.getBoundingClientRect().left
  else if (last) line = last.getBoundingClientRect().right
  return {
    parentId: nidOf(section) ?? null,
    index,
    wrap: false,
    indicator: { x: line - 1.5, y: bounds.top + 4, w: INDICATOR, h: bounds.height - 8 },
  }
}

function nearestColumn(section: Element, x: number): Element | null {
  let best = Number.POSITIVE_INFINITY
  let found: Element | null = null
  section.querySelectorAll(':scope > [data-role="cols"] > [data-role="col"]').forEach((column) => {
    const rect = column.getBoundingClientRect()
    const distance = x < rect.left ? rect.left - x : x > rect.right ? x - rect.right : 0
    if (distance < best) {
      best = distance
      found = column
    }
  })
  return found
}

function blockDrop(column: Element, skip: string | null, y: number): DropTarget {
  const blocks = children(column, ':scope > [data-role="blk"]', skip)
  const index = countBefore(blocks, (rect) => y > rect.top + rect.height / 2)
  const bounds = column.getBoundingClientRect()
  const next = blocks[index]
  const last = blocks.at(-1)
  let line = bounds.top + bounds.height / 2
  if (next) line = next.getBoundingClientRect().top
  else if (last) line = last.getBoundingClientRect().bottom
  return {
    parentId: nidOf(column) ?? null,
    index,
    wrap: false,
    indicator: {
      x: bounds.left + 4,
      y: line - 1.5,
      w: Math.max(8, bounds.width - 8),
      h: INDICATOR,
    },
  }
}

export function computeDrop(
  source: DragSource,
  doc: MailDoc,
  x: number,
  y: number
): DropTarget | null {
  const type = sourceType(source, doc)
  if (!type) return null
  const skip = source.mode === 'move' ? source.id : null
  const mail = document.querySelector('[data-role="mail"]')
  const page = document.querySelector('[data-role="page"]')
  if (!mail || !page) return null
  const pageBounds = page.getBoundingClientRect()
  if (x < pageBounds.left || x > pageBounds.right || y < pageBounds.top || y > pageBounds.bottom) {
    return null
  }
  if (type === 'section') return rootDrop(mail, skip, y)
  const stack = document.elementsFromPoint(x, y)
  const section = stack.find((element) => roleOf(element) === 'sec' && nidOf(element))
  const open = (element: Element | undefined) =>
    element !== undefined && acceptsChildren(doc, nidOf(element) ?? '')
  if (type === 'column') return section && open(section) ? columnDrop(section, skip, x) : null
  const hit = stack.find((element) => roleOf(element) === 'col' && nidOf(element))
  if (hit && !open(hit)) return null
  let column = hit ?? null
  if (!column && section && open(section)) column = nearestColumn(section, x)
  if (column) return blockDrop(column, skip, y)
  return { ...rootDrop(mail, skip, y), wrap: true }
}
