export type NodeType =
  'section' | 'column' | 'text' | 'image' | 'button' | 'divider' | 'spacer' | 'social'

export type Align = 'left' | 'center' | 'right'
export type VerticalAlign = 'top' | 'middle' | 'bottom'
export type DividerStyle = 'solid' | 'dashed' | 'dotted'
export type NetworkKey = 'web' | 'linkedin' | 'x' | 'github' | 'youtube'
export type FontKey = 'roboto' | 'arial' | 'georgia' | 'mono'
export type Device = 'desktop' | 'tablet' | 'mobile'
export type LeftTab = 'blocks' | 'presets' | 'tree'
export type Pane = 'left' | 'canvas' | 'right'
export type SectionPreset = 'hdr' | 'ftr' | 'cta' | 'two'

export type PropKey =
  | 'bg'
  | 'py'
  | 'px'
  | 'r'
  | 'va'
  | 'fs'
  | 'color'
  | 'align'
  | 'lh'
  | 'fw'
  | 'src'
  | 'alt'
  | 'w'
  | 'href'
  | 'label'
  | 'full'
  | 'ipy'
  | 'ipx'
  | 'th'
  | 'style'
  | 'h'
  | 'size'

export type PropValue = string | number
export type NodeProps = Partial<Record<PropKey, PropValue>>

export type MailNode = {
  id: string
  type: NodeType
  p: NodeProps
  c?: MailNode[]
  html?: string
  nets?: NetworkKey[]
}

export type MailDoc = {
  subject: string
  pre: string
  bg: string
  font: FontKey
  brand: string
  root: MailNode[]
}

export type DocColourKey = 'bg' | 'brand'

export type EmailTemplate = {
  id: string
  name: string
  subject: string
  edited: string
  body: string
  preheader: string
  variables: string[]
  doc: string | null
}

export type NewKind = NodeType | `sec:${SectionPreset}`

export type DragSource =
  { mode: 'new'; kind: NewKind; label: string } | { mode: 'move'; id: string }

export type Rect = { x: number; y: number; w: number; h: number }

export type DropTarget = {
  parentId: string | null
  index: number
  wrap: boolean
  indicator: Rect
}
