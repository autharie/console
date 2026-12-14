export type NodeType =
  'section' | 'column' | 'text' | 'image' | 'button' | 'divider' | 'spacer' | 'social' | 'foreign'

export type BlockType = Exclude<NodeType, 'foreign'>

export type Align = 'left' | 'center' | 'right'
export type VerticalAlign = 'top' | 'middle' | 'bottom'
export type DividerStyle = 'solid' | 'dashed' | 'dotted'
export type NetworkKey = 'web' | 'linkedin' | 'x' | 'github' | 'youtube'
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

export type FerriskeyBreakpoints = Record<string, Record<string, unknown>>

export type FerriskeyNode = {
  id: string
  type: string
  name?: string
  props: Record<string, unknown>
  breakpoints?: FerriskeyBreakpoints
  styles: Record<string, unknown>
  children: FerriskeyNode[]
  content?: string
}

export type RawNode = { type: string } & Record<string, unknown>

export type StructureNode = FerriskeyNode | RawNode

export type FerriskeyStructure = { children: StructureNode[]; [key: string]: unknown }

export type SocialElement = { id?: string; href?: string }

export type MailExtra = {
  name?: string
  breakpoints?: FerriskeyBreakpoints
  styles?: Record<string, unknown>
  props?: Record<string, unknown>
  content?: string
  elements?: Partial<Record<NetworkKey, SocialElement>>
}

export type MailNode = {
  id: string
  type: NodeType
  p: NodeProps
  c?: MailNode[]
  html?: string
  nets?: NetworkKey[]
  x?: MailExtra
  raw?: RawNode
}

export type MailDoc = {
  root: MailNode[]
  x?: Record<string, unknown>
}

export type NewKind = BlockType | `sec:${SectionPreset}`

export type DragSource =
  { mode: 'new'; kind: NewKind; label: string } | { mode: 'move'; id: string }

export type Rect = { x: number; y: number; w: number; h: number }

export type DropTarget = {
  parentId: string | null
  index: number
  wrap: boolean
  indicator: Rect
}
