import { CONTAINER_TYPES } from '../data/blocks'
import { BLOCK_TYPES } from '../types'
import type { BlockNode, BlockProps, BlockType, NodeExtras, NodeType, PropKey } from '../types'

export type FerriskeyNode = {
  id: string
  type: string
  name?: string
  props: Record<string, unknown>
  breakpoints?: Record<string, unknown>
  styles: Record<string, unknown>
  children: FerriskeyNode[]
  content?: string
}

type Kind = 'str' | 'px' | 'pct' | 'num' | 'bool'
type Field = readonly [PropKey, string, Kind]
type Scalar = string | number

const INPUTS: ReadonlyArray<BlockType> = [
  'username_input',
  'first_name_input',
  'last_name_input',
  'email_input',
  'password_input',
  'password_confirm_input',
  'totp_input',
  'user_code_input',
  'input',
]

const BUTTONS: ReadonlyArray<BlockType> = [
  'submit_button',
  'passkey_button',
  'magic_link_button',
  'consent_allow_button',
  'consent_deny_button',
  'device_approve_button',
  'device_deny_button',
]

const LINKS: ReadonlyArray<BlockType> = [
  'forgot_password_link',
  'register_link',
  'back_to_login_link',
]

const LABEL_TYPES: ReadonlySet<NodeType> = new Set([...INPUTS, 'consent_scopes', 'device_consent'])

const CONTENT_TYPES: ReadonlySet<NodeType> = new Set([
  'heading',
  'text',
  'button',
  ...BUTTONS,
  ...LINKS,
])

const INPUT_FIELDS: ReadonlyArray<Field> = [
  ['ph', 'placeholder', 'str'],
  ['helper', 'helperText', 'str'],
  ['name', 'name', 'str'],
  ['type', 'type', 'str'],
]

const BUTTON_FIELDS: ReadonlyArray<Field> = [['full', 'fullWidth', 'bool']]

const FIELDS: Partial<Record<NodeType, ReadonlyArray<Field>>> = {
  container: [
    ['dir', 'direction', 'str'],
    ['gap', 'gap', 'px'],
    ['pad', 'padding', 'px'],
    ['align', 'align', 'str'],
    ['w', 'width', 'pct'],
    ['bg', 'backgroundColor', 'str'],
    ['r', 'borderRadius', 'px'],
  ],
  card: [
    ['maxw', 'maxWidth', 'px'],
    ['align', 'align', 'str'],
  ],
  'card-header': [
    ['ta', 'textAlign', 'str'],
    ['gap', 'gap', 'px'],
  ],
  'card-content': [['gap', 'gap', 'px']],
  'card-footer': [['gap', 'gap', 'px']],
  heading: [
    ['level', 'level', 'num'],
    ['fs', 'fontSize', 'px'],
    ['fw', 'fontWeight', 'num'],
    ['color', 'color', 'str'],
    ['ta', 'textAlign', 'str'],
  ],
  text: [
    ['fs', 'fontSize', 'px'],
    ['color', 'color', 'str'],
    ['ta', 'textAlign', 'str'],
  ],
  image: [
    ['src', 'src', 'str'],
    ['alt', 'alt', 'str'],
    ['w', 'width', 'px'],
    ['align', 'align', 'str'],
    ['r', 'borderRadius', 'px'],
  ],
  spacer: [['h', 'height', 'px']],
  divider: [
    ['th', 'thickness', 'px'],
    ['w', 'width', 'pct'],
  ],
  button: [
    ['href', 'href', 'str'],
    ['variant', 'variant', 'str'],
    ['full', 'fullWidth', 'bool'],
  ],
  ...Object.fromEntries(INPUTS.map((type) => [type, INPUT_FIELDS])),
  ...Object.fromEntries(BUTTONS.map((type) => [type, BUTTON_FIELDS])),
}

export const FRAME_ID = 'autharie-frame'

const FRAME_PROPS = {
  display: 'flex',
  direction: 'column',
  justifyContent: 'center',
  minHeight: '100vh',
}

const FOOTER_ALIGN: Readonly<Record<string, string>> = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
}

const FOOTER_KEYS = ['direction', 'alignItems']

const TOP_KEYS: ReadonlySet<string> = new Set([
  'id',
  'type',
  'name',
  'props',
  'breakpoints',
  'styles',
  'children',
  'content',
])

const fieldsOf = (type: NodeType): ReadonlyArray<Field> => FIELDS[type] ?? []

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const fail = (field: string): never => {
  throw new Error(`Malformed portal page: ${field}`)
}

const blockTypeOf = (value: string): BlockType | undefined => BLOCK_TYPES.find((t) => t === value)

const withUnit = (value: unknown, suffix: string): number | undefined => {
  if (typeof value !== 'string' || !value.endsWith(suffix)) return undefined
  const n = Number(value.slice(0, -suffix.length))
  return Number.isFinite(n) && `${n}${suffix}` === value ? n : undefined
}

function readValue(kind: Kind, raw: unknown): Scalar | undefined {
  switch (kind) {
    case 'str':
      return typeof raw === 'string' && raw !== '' ? raw : undefined
    case 'px':
      return withUnit(raw, 'px')
    case 'pct':
      return withUnit(raw, '%')
    case 'num': {
      const n = typeof raw === 'string' && raw !== '' ? Number(raw) : Number.NaN
      return Number.isFinite(n) && String(n) === raw ? n : undefined
    }
    case 'bool':
      return raw === 'true' ? 1 : raw === 'false' ? 0 : undefined
  }
}

function writeValue(kind: Kind, value: unknown): string | undefined {
  if (kind === 'str') return typeof value === 'string' && value !== '' ? value : undefined
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  switch (kind) {
    case 'px':
      return `${value}px`
    case 'pct':
      return `${value}%`
    case 'num':
      return String(value)
    case 'bool':
      return value === 0 ? 'false' : 'true'
  }
}

export function consumedKeys(type: NodeType, key: PropKey | 'content'): string[] {
  if (key === 'content') return LABEL_TYPES.has(type) ? ['label'] : []
  if (type === 'card-footer' && key === 'ta') return FOOTER_KEYS
  return fieldsOf(type)
    .filter((field) => field[0] === key)
    .map((field) => field[1])
}

export function mappedKeys(type: NodeType): ReadonlySet<string> {
  return new Set([
    ...fieldsOf(type).map((field) => field[1]),
    ...(type === 'card-footer' ? FOOTER_KEYS : []),
    ...(LABEL_TYPES.has(type) ? ['label'] : []),
  ])
}

function extrasOf(
  raw: Record<string, unknown>,
  props: Record<string, unknown>
): NodeExtras | undefined {
  const extras: NodeExtras = {}
  if (typeof raw.name === 'string') extras.name = raw.name
  if (isRecord(raw.breakpoints)) extras.breakpoints = raw.breakpoints
  if (isRecord(raw.styles) && Object.keys(raw.styles).length) extras.styles = raw.styles
  if (Object.keys(props).length) extras.props = props
  return Object.keys(extras).length ? extras : undefined
}

function fits(raw: Record<string, unknown>, type: BlockType | undefined): type is BlockType {
  if (type === undefined) return false
  if (typeof raw.id !== 'string' || raw.id === '') return false
  if (!Object.keys(raw).every((key) => TOP_KEYS.has(key))) return false
  if (!isRecord(raw.props) || !isRecord(raw.styles) || !Array.isArray(raw.children)) return false
  if (raw.name !== undefined && typeof raw.name !== 'string') return false
  if (raw.breakpoints !== undefined && !isRecord(raw.breakpoints)) return false
  if (raw.content !== undefined && (typeof raw.content !== 'string' || !CONTENT_TYPES.has(type))) {
    return false
  }
  return raw.children.length === 0 || CONTAINER_TYPES.has(type)
}

function nodeOf(value: unknown, at: string, trail: string): BlockNode {
  if (!isRecord(value)) return fail(at)
  if (typeof value.type !== 'string') return fail(`${at}.type`)
  const type = blockTypeOf(value.type)
  if (!fits(value, type) || type === undefined) {
    const id = typeof value.id === 'string' && value.id !== '' ? value.id : `foreign-${trail}`
    return { id, type: 'foreign', p: {}, raw: value }
  }
  const props = value.props as Record<string, unknown>
  const children = value.children as unknown[]
  const read: Record<string, Scalar> = {}
  const left = { ...props }
  for (const [key, fkKey, kind] of fieldsOf(type)) {
    const got = readValue(kind, props[fkKey])
    if (got === undefined) continue
    read[key] = got
    delete left[fkKey]
  }
  if (type === 'card-footer') {
    const ta = Object.keys(FOOTER_ALIGN).find((key) => FOOTER_ALIGN[key] === props.alignItems)
    if (props.direction === 'column' && ta !== undefined) {
      read.ta = ta
      for (const key of FOOTER_KEYS) delete left[key]
    }
  }
  const out: BlockNode = { id: value.id as string, type, p: read as BlockProps }
  if (LABEL_TYPES.has(type)) {
    if (typeof props.label === 'string') {
      out.content = props.label
      delete left.label
    }
  } else if (typeof value.content === 'string') {
    out.content = value.content
  }
  if (children.length || CONTAINER_TYPES.has(type)) {
    out.c = children.map((child, index) =>
      nodeOf(child, `${at}.children[${index}]`, `${trail}-${index}`)
    )
  }
  const x = extrasOf(value, left)
  if (x) out.x = x
  return out
}

const isFrame = (tree: unknown[]): tree is [Record<string, unknown>] =>
  tree.length === 1 &&
  isRecord(tree[0]) &&
  tree[0].id === FRAME_ID &&
  tree[0].type === 'div' &&
  Array.isArray(tree[0].children)

export function fromFerriskey(tree: unknown): BlockNode[] {
  if (!Array.isArray(tree)) return fail('tree')
  const items: unknown[] = isFrame(tree) ? (tree[0].children as unknown[]) : tree
  return items.map((item, index) => nodeOf(item, `tree[${index}]`, String(index)))
}

function mappedProps(node: BlockNode, type: NodeType): Record<string, unknown> {
  const mapped: Record<string, unknown> = {}
  for (const [key, fkKey, kind] of fieldsOf(type)) {
    const written = writeValue(kind, node.p[key])
    if (written !== undefined) mapped[fkKey] = written
  }
  if (type === 'card-footer' && node.p.ta !== undefined) {
    const alignItems = FOOTER_ALIGN[node.p.ta]
    if (alignItems !== undefined) {
      mapped.direction = 'column'
      mapped.alignItems = alignItems
    }
  }
  if (LABEL_TYPES.has(type) && node.content !== undefined) mapped.label = node.content
  return mapped
}

function rawOf(node: BlockNode): FerriskeyNode {
  const raw = node.raw as FerriskeyNode
  const renamed = isRecord(raw) && typeof raw.id === 'string' && raw.id !== '' && raw.id !== node.id
  return renamed ? { ...raw, id: node.id } : raw
}

function nodeTo(node: BlockNode): FerriskeyNode {
  if (node.type === 'foreign') return rawOf(node)
  const x = node.x
  return {
    id: node.id,
    type: node.type,
    ...(x?.name !== undefined ? { name: x.name } : {}),
    props: { ...x?.props, ...mappedProps(node, node.type) },
    ...(x?.breakpoints ? { breakpoints: x.breakpoints } : {}),
    styles: x?.styles ?? {},
    children: (node.c ?? []).map(nodeTo),
    ...(CONTENT_TYPES.has(node.type) && node.content !== undefined
      ? { content: node.content }
      : {}),
  }
}

export const toFerriskey = (tree: BlockNode[]): FerriskeyNode[] =>
  tree.length === 0
    ? []
    : [
        {
          id: FRAME_ID,
          type: 'div',
          props: { ...FRAME_PROPS },
          styles: {},
          children: tree.map(nodeTo),
        },
      ]
