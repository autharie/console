import { logoDataUri } from '../data/logo'
import type { MailNode, NodeType } from '../types'

export const newId = () => `n${crypto.randomUUID()}`

const DEFAULT_BRAND = '#5B3CE6'

const blueprint = (type: NodeType, brand: string): Omit<MailNode, 'id'> => {
  switch (type) {
    case 'section':
      return { type, p: { bg: '#FFFFFF', py: 24, px: 24, r: 0 }, c: [createNode('column', brand)] }
    case 'column':
      return { type, p: { bg: '', va: 'top', py: 0, px: 0 }, c: [] }
    case 'text':
      return {
        type,
        p: { fs: 15, color: '#221F27', align: 'left', lh: 1.6, fw: 400, py: 6, px: 0 },
        html: 'Write your text here. Insert a variable from the list on the right.',
      }
    case 'image':
      return {
        type,
        p: {
          src: logoDataUri(DEFAULT_BRAND),
          alt: 'Logo',
          w: 56,
          align: 'center',
          href: '',
          r: 0,
          py: 8,
          px: 0,
        },
      }
    case 'button':
      return {
        type,
        p: {
          label: 'Click here',
          href: '{{verify_url}}',
          bg: brand,
          color: '#FFFFFF',
          r: 6,
          fs: 15,
          align: 'left',
          full: 0,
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
        p: { align: 'center', size: 30, color: DEFAULT_BRAND, py: 8 },
        nets: ['web', 'linkedin', 'x'],
      }
  }
}

export function createNode(type: NodeType, brand = DEFAULT_BRAND): MailNode {
  return { id: newId(), ...blueprint(type, brand) }
}

export function reidentify(node: MailNode) {
  node.id = newId()
  node.c?.forEach(reidentify)
}
