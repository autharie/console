import { accepts, ROOT } from '../../model/tree'
import type { BlockType, DropTarget } from '../../types'

const isElement = (el: Element): el is HTMLElement => el instanceof HTMLElement

const within = (page: Element, x: number, y: number) => {
  const r = page.getBoundingClientRect()
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
}

const indicatorFor = (
  container: HTMLElement,
  kids: HTMLElement[],
  index: number,
  row: boolean
): DropTarget['indicator'] => {
  const cr = container.getBoundingClientRect()
  if (!kids.length) {
    return row
      ? { x: cr.left + cr.width / 2 - 1.5, y: cr.top + 4, w: 3, h: Math.max(8, cr.height - 8) }
      : {
          x: cr.left + 8,
          y: cr.top + Math.min(cr.height / 2, 40) - 1.5,
          w: Math.max(8, cr.width - 16),
          h: 3,
        }
  }
  const after = index >= kids.length
  const anchor = kids[after ? kids.length - 1 : index].getBoundingClientRect()
  if (row) {
    const edge = after ? anchor.right : anchor.left
    return { x: edge - 1.5, y: cr.top + 4, w: 3, h: Math.max(8, cr.height - 8) }
  }
  const edge = after ? anchor.bottom : anchor.top
  return { x: cr.left + 8, y: edge - 1.5, w: Math.max(8, cr.width - 16), h: 3 }
}

export function computeDrop(
  type: BlockType,
  dragId: string | null,
  x: number,
  y: number
): DropTarget | null {
  const page = document.querySelector('[data-page]')
  if (!page || !within(page, x, y)) return null
  const dragEl = dragId ? page.querySelector<HTMLElement>(`[data-nid="${dragId}"]`) : null
  const container = document
    .elementsFromPoint(x, y)
    .filter(isElement)
    .find(
      (el) =>
        el.dataset.ct !== undefined &&
        !(dragEl && dragEl.contains(el)) &&
        accepts(el.dataset.ct, type)
    )
  if (!container) return null
  const row = container.dataset.dir === 'row'
  const kids = [...container.children]
    .filter(isElement)
    .filter((c) => c.dataset.nid && c.dataset.nid !== dragId && c.dataset.nid !== ROOT)
  const index = kids.filter((c) => {
    const r = c.getBoundingClientRect()
    return row ? x > r.left + r.width / 2 : y > r.top + r.height / 2
  }).length
  return {
    parentId: container.dataset.ct === ROOT ? ROOT : (container.dataset.nid ?? ROOT),
    index,
    indicator: indicatorFor(container, kids, index, row),
  }
}
