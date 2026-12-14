import { NETWORK_KEYS } from '../data/builder-constants'
import { newId } from '../model/factory'
import type {
  BlockType,
  FerriskeyNode,
  FerriskeyStructure,
  MailDoc,
  MailExtra,
  MailNode,
  NetworkKey,
  NodeProps,
  PropKey,
  PropValue,
  RawNode,
  SocialElement,
  StructureNode,
} from '../types'

type Values = Partial<Record<PropKey, PropValue>>
type Codec = {
  read: (raw: unknown) => PropValue | undefined
  write: (value: PropValue) => string | undefined
}
type Field = {
  attr: string
  keys: PropKey[]
  read: (raw: unknown) => Values | undefined
  write: (p: NodeProps) => string | undefined
}
type Level = 'root' | 'section' | 'column'

const HEX = /^#[0-9a-f]{3,8}$/i
const NUMBER = /^-?\d+(?:\.\d+)?$/
const LENGTH = /^(\d+(?:\.\d+)?)(px)?$/
const NODE_KEYS = new Set([
  'id',
  'type',
  'name',
  'props',
  'breakpoints',
  'styles',
  'children',
  'content',
])
const ELEMENT = 'mj-social-element'

const DEFAULT_HREF: Record<NetworkKey, string> = {
  web: 'https://example.com',
  linkedin: 'https://www.linkedin.com',
  x: 'https://x.com',
  github: 'https://github.com',
  youtube: 'https://www.youtube.com',
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isNetwork = (value: unknown): value is NetworkKey => NETWORK_KEYS.some((key) => key === value)

function fail(path: string, rule: string): never {
  throw new Error(`Invalid email structure: ${path} ${rule}`)
}

const unit = (suffix: string): Codec => {
  const pattern = new RegExp(`^(-?\\d+(?:\\.\\d+)?)${suffix}$`)
  return {
    read: (raw) => {
      const match = typeof raw === 'string' ? pattern.exec(raw) : null
      return match?.[1] === undefined ? undefined : Number(match[1])
    },
    write: (value) =>
      typeof value === 'number' && Number.isFinite(value) ? `${value}${suffix}` : undefined,
  }
}

const PX = unit('px')
const PCT = unit('%')

const NUM: Codec = {
  read: (raw) => (typeof raw === 'string' && NUMBER.test(raw) ? Number(raw) : undefined),
  write: (value) =>
    typeof value === 'number' && Number.isFinite(value) ? String(value) : undefined,
}

const TEXT: Codec = {
  read: (raw) => (typeof raw === 'string' ? raw : undefined),
  write: (value) => (typeof value === 'string' ? value : undefined),
}

const COLOUR: Codec = {
  read: (raw) => (typeof raw === 'string' && HEX.test(raw) ? raw : undefined),
  write: (value) => (typeof value === 'string' && HEX.test(value) ? value : undefined),
}

const oneOf = (options: readonly string[]): Codec => ({
  read: (raw) => (typeof raw === 'string' && options.includes(raw) ? raw : undefined),
  write: (value) => (typeof value === 'string' && options.includes(value) ? value : undefined),
})

const ALIGN = oneOf(['left', 'center', 'right'])

const simple = (key: PropKey, attr: string, codec: Codec): Field => ({
  attr,
  keys: [key],
  read: (raw) => {
    const value = codec.read(raw)
    return value === undefined ? undefined : { [key]: value }
  },
  write: (p) => {
    const value = p[key]
    return value === undefined ? undefined : codec.write(value)
  },
})

function lengths(raw: unknown): number[] | undefined {
  if (typeof raw !== 'string') return undefined
  const tokens = raw.trim().split(/\s+/)
  const values: number[] = []
  for (const token of tokens) {
    const match = LENGTH.exec(token)
    if (!match?.[1]) return undefined
    const value = Number(match[1])
    if (!match[2] && value !== 0) return undefined
    values.push(value)
  }
  return values
}

const numberOf = (value: PropValue | undefined) => (typeof value === 'number' ? value : 0)

const pair = (attr: string, first: PropKey, second: PropKey): Field => ({
  attr,
  keys: [first, second],
  read: (raw) => {
    const values = lengths(raw)
    const a = values?.[0]
    if (a === undefined || !values || values.length > 2) return undefined
    return { [first]: a, [second]: values[1] ?? a }
  },
  write: (p) =>
    p[first] === undefined && p[second] === undefined
      ? undefined
      : `${numberOf(p[first])}px ${numberOf(p[second])}px`,
})

const vertical = (attr: string, key: PropKey): Field => ({
  attr,
  keys: [key],
  read: (raw) => {
    const values = lengths(raw)
    const a = values?.[0]
    if (a === undefined || !values || values.length !== 2 || values[1] !== 0) return undefined
    return { [key]: a }
  },
  write: (p) => (p[key] === undefined ? undefined : `${numberOf(p[key])}px 0px`),
})

const full: Field = {
  attr: 'width',
  keys: ['full'],
  read: (raw) => (raw === '100%' ? { full: 1 } : undefined),
  write: (p) => (p.full ? '100%' : undefined),
}

const FIELDS: Record<BlockType, Field[]> = {
  section: [
    simple('bg', 'background-color', COLOUR),
    pair('padding', 'py', 'px'),
    simple('r', 'border-radius', PX),
  ],
  column: [
    simple('bg', 'background-color', COLOUR),
    simple('va', 'vertical-align', oneOf(['top', 'middle', 'bottom'])),
    pair('padding', 'py', 'px'),
  ],
  text: [
    simple('fs', 'font-size', PX),
    simple('color', 'color', COLOUR),
    simple('align', 'align', ALIGN),
    simple('lh', 'line-height', NUM),
    simple('fw', 'font-weight', NUM),
    pair('padding', 'py', 'px'),
  ],
  image: [
    simple('src', 'src', TEXT),
    simple('alt', 'alt', TEXT),
    simple('w', 'width', PX),
    simple('align', 'align', ALIGN),
    simple('href', 'href', TEXT),
    simple('r', 'border-radius', PX),
    pair('padding', 'py', 'px'),
  ],
  button: [
    simple('href', 'href', TEXT),
    simple('bg', 'background-color', COLOUR),
    simple('color', 'color', COLOUR),
    simple('r', 'border-radius', PX),
    simple('fs', 'font-size', PX),
    simple('align', 'align', ALIGN),
    full,
    pair('inner-padding', 'ipy', 'ipx'),
    vertical('padding', 'py'),
  ],
  divider: [
    simple('color', 'border-color', COLOUR),
    simple('w', 'width', PCT),
    simple('th', 'border-width', PX),
    simple('style', 'border-style', oneOf(['solid', 'dashed', 'dotted'])),
    vertical('padding', 'py'),
  ],
  spacer: [simple('h', 'height', PX)],
  social: [
    simple('align', 'align', ALIGN),
    simple('size', 'icon-size', PX),
    simple('color', 'color', COLOUR),
    vertical('padding', 'py'),
  ],
}

const MJ_TYPE: Record<BlockType, string> = {
  section: 'mj-section',
  column: 'mj-column',
  text: 'mj-text',
  image: 'mj-image',
  button: 'mj-button',
  divider: 'mj-divider',
  spacer: 'mj-spacer',
  social: 'mj-social',
}

const BLOCK_TYPES: ReadonlyArray<BlockType> = [
  'text',
  'image',
  'button',
  'divider',
  'spacer',
  'social',
]

const KNOWN: Record<Level, Record<string, BlockType>> = {
  root: { 'mj-section': 'section' },
  section: { 'mj-column': 'column' },
  column: Object.fromEntries(BLOCK_TYPES.map((type) => [MJ_TYPE[type], type])),
}

const HOLDS_CONTENT = new Set<BlockType>(['text', 'button'])
const HOLDS_CHILDREN = new Set<BlockType>(['section', 'column'])

function wellShaped(value: Record<string, unknown>): boolean {
  if (Object.keys(value).some((key) => !NODE_KEYS.has(key))) return false
  if (typeof value.id !== 'string') return false
  if (!isObject(value.props) || !isObject(value.styles) || !Array.isArray(value.children)) {
    return false
  }
  if (value.name !== undefined && typeof value.name !== 'string') return false
  if (value.content !== undefined && typeof value.content !== 'string') return false
  return value.breakpoints === undefined || isObject(value.breakpoints)
}

function readFields(
  fields: Field[],
  props: Record<string, unknown>
): { p: NodeProps; rest: Record<string, unknown> } {
  const p: NodeProps = {}
  const rest = { ...props }
  for (const field of fields) {
    const raw = props[field.attr]
    const values = raw === undefined ? undefined : field.read(raw)
    if (!values) continue
    Object.assign(p, values)
    if (field.write(values) === raw) delete rest[field.attr]
  }
  return { p, rest }
}

type Kept = { elements?: MailExtra['elements']; content?: string }

function extrasOf(
  value: Record<string, unknown>,
  rest: Record<string, unknown>,
  kept: Kept = {}
): MailExtra | undefined {
  const x: MailExtra = {}
  if (typeof value.name === 'string') x.name = value.name
  if (isObject(value.breakpoints)) x.breakpoints = value.breakpoints as MailExtra['breakpoints']
  if (isObject(value.styles) && Object.keys(value.styles).length) x.styles = value.styles
  if (Object.keys(rest).length) x.props = rest
  if (kept.content !== undefined) x.content = kept.content
  if (kept.elements && Object.keys(kept.elements).length) x.elements = kept.elements
  return Object.keys(x).length ? x : undefined
}

const ENTITY = /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi
const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
}

function decodeText(html: string) {
  return html.replace(ENTITY, (match, name: string) => {
    if (name.startsWith('#')) {
      const hex = name[1] === 'x' || name[1] === 'X'
      const code = Number.parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10)
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match
    }
    return NAMED_ENTITIES[name.toLowerCase()] ?? match
  })
}

export const escapeText = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const textOfHtml = (html: string) => decodeText(html.replace(/<[^>]*>/g, ''))

function labelOf(content: string): { text: string; raw?: string } {
  const text = decodeText(content)
  return escapeText(text) === content ? { text } : { text: textOfHtml(content), raw: content }
}

const elementId = (nodeId: string, network: NetworkKey) =>
  `${nodeId.slice(0, 63 - network.length)}-${network}`

function readSocial(
  nodeId: string,
  children: unknown[]
): { nets: NetworkKey[]; elements: NonNullable<MailExtra['elements']> } | undefined {
  const nets: NetworkKey[] = []
  const elements: NonNullable<MailExtra['elements']> = {}
  for (const child of children) {
    if (!isObject(child) || child.type !== ELEMENT || !wellShaped(child)) return undefined
    const props = child.props as Record<string, unknown>
    const { name, href } = props
    if (Object.keys(props).length !== 2 || !isNetwork(name) || typeof href !== 'string') {
      return undefined
    }
    const empty = Object.keys(child.styles as object).length === 0
    if (!empty || child.name !== undefined || child.breakpoints !== undefined) return undefined
    if (child.content !== undefined || (child.children as unknown[]).length) return undefined
    if (nets.includes(name)) return undefined
    nets.push(name)
    const entry: SocialElement = {}
    if (child.id !== elementId(nodeId, name)) entry.id = child.id as string
    if (href !== DEFAULT_HREF[name]) entry.href = href
    if (Object.keys(entry).length) elements[name] = entry
  }
  return { nets, elements }
}

function foreign(raw: Record<string, unknown> & { type: string }): MailNode {
  const id = typeof raw.id === 'string' ? raw.id : newId()
  return { id, type: 'foreign', p: {}, raw }
}

function readNode(value: unknown, path: string, level: Level): MailNode {
  if (!isObject(value)) fail(path, 'must be an object')
  if (typeof value.type !== 'string') fail(`${path}.type`, 'must be a string')
  const raw = value as RawNode
  const kind = KNOWN[level][value.type]
  if (!kind || !wellShaped(value)) return foreign(raw)
  const id = value.id as string
  const children = value.children as unknown[]
  const hasContent = value.content !== undefined
  if (hasContent && !HOLDS_CONTENT.has(kind)) return foreign(raw)
  if (!HOLDS_CHILDREN.has(kind) && kind !== 'social' && children.length) return foreign(raw)
  const { p, rest } = readFields(FIELDS[kind], value.props as Record<string, unknown>)
  const node: MailNode = { id, type: kind, p }
  if (kind === 'text' && typeof value.content === 'string') node.html = value.content
  let content: string | undefined
  if (kind === 'button' && typeof value.content === 'string') {
    const label = labelOf(value.content)
    p.label = label.text
    content = label.raw
  }
  if (HOLDS_CHILDREN.has(kind)) {
    const inner: Level = kind === 'section' ? 'section' : 'column'
    node.c = children.map((child, index) => readNode(child, `${path}.children[${index}]`, inner))
  }
  let elements: MailExtra['elements']
  if (kind === 'social') {
    const social = readSocial(id, children)
    if (!social) return foreign(raw)
    node.nets = social.nets
    elements = social.elements
  }
  const x = extrasOf(value, rest, { elements, content })
  if (x) node.x = x
  return node
}

export function fromFerriskey(structure: unknown): MailDoc {
  if (!isObject(structure)) fail('structure', 'must be an object')
  const { children, ...rest } = structure
  if (!Array.isArray(children)) fail('structure.children', 'must be an array')
  const doc: MailDoc = {
    root: children.map((child, index) => readNode(child, `structure.children[${index}]`, 'root')),
  }
  if (Object.keys(rest).length) doc.x = rest
  return doc
}

function sameValues(field: Field, values: Values | undefined, p: NodeProps): boolean {
  return values !== undefined && field.keys.every((key) => values[key] === p[key])
}

function writeProps(
  fields: Field[],
  p: NodeProps,
  extra: Record<string, unknown>
): Record<string, unknown> {
  const out = { ...extra }
  for (const field of fields) {
    const written = field.write(p)
    const kept = extra[field.attr]
    if (written === undefined) {
      if (kept !== undefined && field.read(kept) !== undefined) delete out[field.attr]
      continue
    }
    if (kept !== undefined && sameValues(field, field.read(kept), p)) continue
    out[field.attr] = written
  }
  return out
}

function writeElements(node: MailNode): FerriskeyNode[] {
  return (node.nets ?? []).map((network) => {
    const entry = node.x?.elements?.[network]
    return {
      id: entry?.id ?? elementId(node.id, network),
      type: ELEMENT,
      props: { name: network, href: entry?.href ?? DEFAULT_HREF[network] },
      styles: {},
      children: [],
    }
  })
}

function buttonContent(node: MailNode) {
  const label = node.p.label
  if (typeof label !== 'string') return undefined
  const raw = node.x?.content
  return raw !== undefined && textOfHtml(raw) === label ? raw : escapeText(label)
}

function writeNode(node: MailNode): StructureNode {
  if (node.type === 'foreign') {
    if (!node.raw) throw new Error(`The locked block ${node.id} has lost its source`)
    return node.raw
  }
  const kind = node.type
  const content = kind === 'text' ? node.html : kind === 'button' ? buttonContent(node) : undefined
  const children = HOLDS_CHILDREN.has(kind)
    ? (node.c ?? []).map(writeNode)
    : kind === 'social'
      ? writeElements(node)
      : []
  const out: FerriskeyNode = {
    id: node.id,
    type: MJ_TYPE[kind],
    props: writeProps(FIELDS[kind], node.p, node.x?.props ?? {}),
    styles: node.x?.styles ?? {},
    children: children as FerriskeyNode[],
  }
  if (node.x?.name !== undefined) out.name = node.x.name
  if (node.x?.breakpoints !== undefined) out.breakpoints = node.x.breakpoints
  if (typeof content === 'string') out.content = content
  return out
}

export function toFerriskey(doc: MailDoc): FerriskeyStructure {
  return { ...doc.x, children: doc.root.map(writeNode) }
}
