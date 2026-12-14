import type { BlockType, NetworkKey, NodeType, SectionPreset } from '../types'

export const BLOCK_NAMES: Record<NodeType, string> = {
  section: 'Section',
  column: 'Column',
  text: 'Text',
  image: 'Image',
  button: 'Button',
  divider: 'Divider',
  spacer: 'Spacer',
  social: 'Social links',
  foreign: 'Locked block',
}

export const BLOCK_ICONS: Record<NodeType, string> = {
  section: 'M4 5h16v14H4z',
  column: 'M4 5h6v14H4zM14 5h6v14h-6z',
  text: 'M5 6h14M12 6v13M9 19h6',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',
  button: 'M4 8h16v8H4zM9 12h6',
  divider: 'M4 12h16',
  spacer: 'M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4',
  social:
    'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  foreign: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
}

export const TOOL_ICONS = {
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
} as const

export const SAMPLE_VARIABLES: Record<string, string> = {
  'user.first_name': 'Camille',
  'user.last_name': 'Martin',
  'user.email': 'camille@example.com',
  reset_link: 'https://auth.example.com/reset?t=41ab07',
  magic_link: 'https://auth.example.com/magic?t=8f2c91',
  verification_link: 'https://auth.example.com/verify?t=c7d9e2',
}

export const SWATCHES = [
  '#5B3CE6',
  '#0E7C66',
  '#1D4ED8',
  '#C2410C',
  '#111827',
  '#FFFFFF',
  '#F4F2F5',
  '#221F27',
  '#8E8C9A',
]

export const NETWORKS: Record<NetworkKey, string> = {
  web: 'W',
  linkedin: 'in',
  x: 'X',
  github: 'G',
  youtube: 'Y',
}

export const NETWORK_KEYS: ReadonlyArray<NetworkKey> = ['web', 'linkedin', 'x', 'github', 'youtube']

export const LAYOUT_BLOCKS: ReadonlyArray<BlockType> = ['section', 'column']
export const CONTENT_BLOCKS: ReadonlyArray<BlockType> = [
  'text',
  'image',
  'button',
  'divider',
  'spacer',
  'social',
]
export const READY_SECTIONS: ReadonlyArray<{ key: SectionPreset; label: string }> = [
  { key: 'hdr', label: 'Header' },
  { key: 'cta', label: 'Call to action' },
  { key: 'two', label: 'Two columns' },
  { key: 'ftr', label: 'Footer' },
]

export const MAX_COLUMNS = 3
export const HISTORY_LIMIT = 100
export const COALESCE_MS = 900
export const DEFAULT_ACCENT = '#5B3CE6'
