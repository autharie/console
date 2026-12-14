import { DEFAULT_ACCENT } from '../data/builder-constants'
import type { BlockType, MailNode, RawNode } from '../types'

export const newId = () => `n${crypto.randomUUID()}`

const blueprint = (type: BlockType): Omit<MailNode, 'id'> => {
  switch (type) {
    case 'section':
      return { type, p: { bg: '#FFFFFF', py: 24, px: 24, r: 0 }, c: [createNode('column')] }
    case 'column':
      return { type, p: { va: 'top', py: 0, px: 0 }, c: [] }
    case 'text':
      return {
        type,
        p: { fs: 15, color: '#221F27', align: 'left', lh: 1.6, fw: 400, py: 6, px: 0 },
        html: 'Write your text here. Insert a variable from the list on the right.',
      }
    case 'image':
      return { type, p: { w: 120, align: 'center', r: 0, py: 8, px: 0 } }
    case 'button':
      return {
        type,
        p: {
          label: 'Click here',
          href: '#',
          bg: DEFAULT_ACCENT,
          color: '#FFFFFF',
          r: 6,
          fs: 15,
          align: 'left',
          ipy: 12,
          ipx: 24,
          py: 6,
        },
      }
    case 'divider':
      return { type, p: { color: '#E2DFE6', w: 100, th: 1, style: 'solid', py: 12 } }
    case 'spacer':
      return { type, p: { h: 24 } }
    case 'social':
      return {
        type,
        p: { align: 'center', size: 30, color: DEFAULT_ACCENT, py: 8 },
        nets: ['web', 'linkedin', 'x'],
        x: { props: { mode: 'horizontal' } },
      }
  }
}

export function createNode(type: BlockType): MailNode {
  return { id: newId(), ...blueprint(type) }
}

function reidentifyRaw(raw: RawNode): RawNode {
  const copy: Record<string, unknown> = { ...raw }
  if (typeof copy.id === 'string') copy.id = newId()
  if (Array.isArray(copy.children)) {
    copy.children = copy.children.map((child: unknown) =>
      typeof child === 'object' && child !== null && typeof (child as RawNode).type === 'string'
        ? reidentifyRaw(child as RawNode)
        : child
    )
  }
  return copy as RawNode
}

export function reidentify(node: MailNode) {
  if (node.raw) {
    node.raw = reidentifyRaw(node.raw)
    node.id = typeof node.raw.id === 'string' ? node.raw.id : newId()
  } else node.id = newId()
  if (node.x?.elements) {
    for (const element of Object.values(node.x.elements)) delete element.id
  }
  node.c?.forEach(reidentify)
}
