import { useState, type ReactNode } from 'react'

import { Icon, ICON } from '@/components/mockup/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

import {
  BLOCK_NAMES,
  FONTS,
  NETWORK_KEYS,
  SAMPLE_VARIABLES,
  TOOL_ICONS,
} from '../../data/builder-constants'
import { readNumber, readText } from '../../model/node-props'
import type {
  DocColourKey,
  MailDoc,
  MailNode,
  NetworkKey,
  NodeProps,
  PropKey,
  PropValue,
} from '../../types'
import {
  ColourField,
  NumberField,
  PanelField,
  SegmentField,
  TextField,
  VariableChips,
} from './property-fields'

export type FormatCommand = 'bold' | 'italic' | 'underline'

export type RightPanelHandlers = {
  onSelect: (id: string | null) => void
  onProp: (id: string, key: PropKey, value: PropValue) => void
  onDocText: (key: 'subject' | 'pre' | 'font', value: string) => void
  onDocColour: (key: DocColourKey, value: string) => void
  onColumns: (id: string, count: number) => void
  onNetwork: (id: string, network: NetworkKey) => void
  onImage: (id: string, file: File) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onInsertVariable: (name: string) => void
  onFormat: (command: FormatCommand) => void
  onLink: (url: string) => void
}

type PanelProps = {
  doc: MailDoc
  variables: string[]
  handlers: RightPanelHandlers
}

const PANEL = 'p-4'
const PANEL_TITLE = 'mb-4 text-[15px]/5 font-medium'

const ALIGN_OPTIONS = [
  ['left', 'Left'],
  ['center', 'Centre'],
  ['right', 'Right'],
] as const

function DocPanel({ doc, variables, handlers }: PanelProps) {
  return (
    <div className={PANEL}>
      <h2 className={PANEL_TITLE}>Email</h2>
      <PanelField label='Subject' hint='Shown in the inbox. Variables work here too.'>
        <Input
          aria-label='Subject'
          value={doc.subject}
          onChange={(event) => handlers.onDocText('subject', event.target.value)}
        />
      </PanelField>
      <PanelField label='Preheader'>
        <Input
          aria-label='Preheader'
          value={doc.pre}
          placeholder='The grey text after the subject'
          onChange={(event) => handlers.onDocText('pre', event.target.value)}
        />
      </PanelField>
      <ColourField
        label='Page background'
        value={doc.bg}
        onChange={(value) => handlers.onDocColour('bg', value)}
      />
      <ColourField
        label='Brand colour'
        value={doc.brand}
        onChange={(value) => handlers.onDocColour('brand', value)}
      />
      <PanelField label='Font'>
        <Select value={doc.font} onValueChange={(value) => handlers.onDocText('font', value)}>
          <SelectTrigger aria-label='Font'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FONTS.map((font) => (
              <SelectItem key={font.key} value={font.key}>
                {font.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PanelField>
      <div className='mt-2 border-t border-border pt-5'>
        <h2 className={PANEL_TITLE}>Variables</h2>
        <p className='mb-4 text-13 text-muted-foreground'>
          Filled in when the email is sent. Select a text block, then click a variable to insert it.
          Preview shows sample values.
        </p>
        <VariableChips
          wide
          names={variables}
          samples={SAMPLE_VARIABLES}
          onPick={handlers.onInsertVariable}
        />
      </div>
    </div>
  )
}

type NodePanelProps = {
  node: MailNode
  variables: string[]
  handlers: RightPanelHandlers
}

type Binder = {
  num: (
    label: string,
    key: PropKey,
    min: number,
    max: number,
    unit: string,
    fallback: number,
    step?: number
  ) => ReactNode
  colour: (label: string, key: PropKey, allowNone?: boolean) => ReactNode
  align: (
    label: string,
    key: PropKey,
    options?: ReadonlyArray<readonly [string, string]>
  ) => ReactNode
  text: (label: string, key: PropKey, placeholder?: string) => ReactNode
}

function bind(node: MailNode, handlers: RightPanelHandlers): Binder {
  const p: NodeProps = node.p
  return {
    num: (label, key, min, max, unit, fallback, step) => (
      <NumberField
        key={key}
        label={label}
        min={min}
        max={max}
        unit={unit}
        step={step}
        value={readNumber(p[key], fallback, min, max)}
        onChange={(value) => handlers.onProp(node.id, key, value)}
      />
    ),
    colour: (label, key, allowNone) => (
      <ColourField
        key={key}
        label={label}
        allowNone={allowNone}
        value={readText(p[key])}
        onChange={(value) => handlers.onProp(node.id, key, value)}
      />
    ),
    align: (label, key, options = ALIGN_OPTIONS) => (
      <SegmentField
        key={key}
        label={label}
        value={readText(p[key])}
        options={options}
        onChange={(value) => handlers.onProp(node.id, key, value)}
      />
    ),
    text: (label, key, placeholder) => (
      <TextField
        key={key}
        label={label}
        placeholder={placeholder}
        value={readText(p[key])}
        onChange={(value) => handlers.onProp(node.id, key, value)}
      />
    ),
  }
}

const KEEP_SELECTION = { 'data-keep-selection': true } as const

function TextControls({ node, variables, handlers }: NodePanelProps) {
  const [link, setLink] = useState('')
  const b = bind(node, handlers)
  const format = [
    ['bold', 'B', 'text-[12.5px] font-bold'],
    ['italic', 'I', 'text-[12.5px] italic'],
    ['underline', 'U', 'text-[12.5px] underline'],
  ] as const
  return (
    <>
      <div className='mb-4 flex gap-1'>
        {format.map(([command, glyph, glyphClass]) => (
          <Button
            key={command}
            size='sm-icon'
            aria-label={command}
            className={glyphClass}
            onClick={() => handlers.onFormat(command)}
            {...KEEP_SELECTION}
          >
            {glyph}
          </Button>
        ))}
      </div>
      <PanelField label='Link' hint='Select some words in the email first.'>
        <div className='flex gap-1.5'>
          <Input
            aria-label='Link URL'
            className='h-8 flex-1'
            placeholder='https://… or {{verify_url}}'
            value={link}
            onChange={(event) => setLink(event.target.value)}
          />
          <Button size='sm' onClick={() => handlers.onLink(link.trim())} {...KEEP_SELECTION}>
            Apply
          </Button>
        </div>
      </PanelField>
      <PanelField label='Insert a variable'>
        <VariableChips names={variables} onPick={handlers.onInsertVariable} />
      </PanelField>
      {b.num('Size', 'fs', 10, 48, ' px', 15)}
      {b.colour('Colour', 'color')}
      {b.align('Align', 'align')}
      <SegmentField
        label='Weight'
        value={Number(node.p.fw ?? 400)}
        options={[
          [400, 'Regular'],
          [500, 'Medium'],
          [700, 'Bold'],
        ]}
        onChange={(value) => handlers.onProp(node.id, 'fw', value)}
      />
      {b.num('Line height', 'lh', 1, 2.4, '', 1.6, 0.1)}
      {b.num('Vertical padding', 'py', 0, 60, ' px', 6)}
    </>
  )
}

function ImageControls({ node, handlers }: NodePanelProps) {
  const b = bind(node, handlers)
  const src = readText(node.p.src)
  return (
    <>
      <TextField
        label='Image URL'
        placeholder='https://… or upload'
        value={src.startsWith('data:') ? '' : src}
        onChange={(value) => handlers.onProp(node.id, 'src', value)}
      />
      <PanelField label='' hint='PNG, JPG or SVG, under 400 KB.'>
        <label className='inline-flex h-7 cursor-pointer items-center justify-center gap-1.5 justify-self-start rounded-md border border-border bg-background px-2.5 text-12-5 font-medium hover:bg-muted'>
          Upload an image
          <input
            type='file'
            accept='image/*'
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) handlers.onImage(node.id, file)
              event.target.value = ''
            }}
          />
        </label>
      </PanelField>
      {b.text('Alt text', 'alt', 'Describe the image')}
      {b.num('Width', 'w', 16, 600, ' px', 56)}
      {b.align('Align', 'align')}
      {b.num('Corner radius', 'r', 0, 60, ' px', 0)}
      {b.num('Vertical padding', 'py', 0, 60, ' px', 8)}
    </>
  )
}

function ButtonControls({ node, variables, handlers }: NodePanelProps) {
  const b = bind(node, handlers)
  return (
    <>
      {b.text('Label', 'label')}
      {b.text('Link', 'href', 'https://… or {{verify_url}}')}
      <div className='-mt-2 mb-4'>
        <VariableChips
          names={variables.filter((name) => name.endsWith('_url'))}
          onPick={(name) => handlers.onProp(node.id, 'href', `{{${name}}}`)}
        />
      </div>
      {b.colour('Background', 'bg')}
      {b.colour('Text colour', 'color')}
      {b.align('Align', 'align')}
      <SegmentField
        label='Width'
        value={node.p.full ? 1 : 0}
        options={[
          [0, 'Auto'],
          [1, 'Full width'],
        ]}
        onChange={(value) => handlers.onProp(node.id, 'full', value)}
      />
      {b.num('Corner radius', 'r', 0, 40, ' px', 6)}
      {b.num('Font size', 'fs', 10, 28, ' px', 15)}
      {b.num('Inner padding, vertical', 'ipy', 4, 32, ' px', 12)}
      {b.num('Inner padding, horizontal', 'ipx', 8, 64, ' px', 24)}
    </>
  )
}

function SocialControls({ node, handlers }: NodePanelProps) {
  const b = bind(node, handlers)
  return (
    <>
      <PanelField label='Networks'>
        <div className='flex flex-wrap gap-1.5'>
          {NETWORK_KEYS.map((network) => {
            const on = (node.nets ?? []).includes(network)
            return (
              <button
                key={network}
                type='button'
                aria-pressed={on}
                onClick={() => handlers.onNetwork(node.id, network)}
                className={cn(
                  'inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-border bg-background px-2.5 font-mono text-[12.5px] text-muted-foreground transition-colors hover:border-border-strong',
                  on && 'border-brand-container bg-brand-soft text-brand'
                )}
              >
                {on ? <Icon d={ICON.check} className='size-[13px]' /> : null}
                {network}
              </button>
            )
          })}
        </div>
      </PanelField>
      {b.colour('Colour', 'color')}
      {b.align('Align', 'align')}
      {b.num('Icon size', 'size', 20, 48, ' px', 30)}
      {b.num('Vertical padding', 'py', 0, 40, ' px', 8)}
    </>
  )
}

function SectionControls({ node, handlers }: NodePanelProps) {
  const b = bind(node, handlers)
  return (
    <>
      <PanelField label='Columns'>
        <div className='inline-flex gap-0.5 justify-self-start rounded-md bg-muted p-0.5'>
          {[1, 2, 3].map((count) => (
            <button
              key={count}
              type='button'
              data-state={(node.c?.length ?? 0) === count ? 'on' : 'off'}
              onClick={() => handlers.onColumns(node.id, count)}
              className='focus-ring inline-flex h-7 cursor-pointer items-center rounded-sm border-0 bg-transparent px-2.5 text-13 font-medium text-muted-foreground data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-seg'
            >
              {count}
            </button>
          ))}
        </div>
      </PanelField>
      {b.colour('Background', 'bg')}
      {b.num('Vertical padding', 'py', 0, 80, ' px', 24)}
      {b.num('Horizontal padding', 'px', 0, 64, ' px', 24)}
      {b.num('Corner radius', 'r', 0, 32, ' px', 0)}
    </>
  )
}

function ColumnControls({ node, handlers }: NodePanelProps) {
  const b = bind(node, handlers)
  return (
    <>
      {b.colour('Background', 'bg', true)}
      {b.align('Vertical align', 'va', [
        ['top', 'Top'],
        ['middle', 'Middle'],
        ['bottom', 'Bottom'],
      ])}
      {b.num('Vertical padding', 'py', 0, 60, ' px', 0)}
      {b.num('Horizontal padding', 'px', 0, 48, ' px', 0)}
    </>
  )
}

function DividerControls({ node, handlers }: NodePanelProps) {
  const b = bind(node, handlers)
  return (
    <>
      {b.colour('Colour', 'color')}
      {b.num('Thickness', 'th', 1, 8, ' px', 1)}
      {b.num('Width', 'w', 10, 100, ' %', 100)}
      {b.align('Style', 'style', [
        ['solid', 'Solid'],
        ['dashed', 'Dashed'],
        ['dotted', 'Dotted'],
      ])}
      {b.num('Vertical padding', 'py', 0, 48, ' px', 12)}
    </>
  )
}

function NodeControls(props: NodePanelProps) {
  switch (props.node.type) {
    case 'section':
      return <SectionControls {...props} />
    case 'column':
      return <ColumnControls {...props} />
    case 'text':
      return <TextControls {...props} />
    case 'image':
      return <ImageControls {...props} />
    case 'button':
      return <ButtonControls {...props} />
    case 'divider':
      return <DividerControls {...props} />
    case 'spacer':
      return bind(props.node, props.handlers).num('Height', 'h', 4, 120, ' px', 24)
    case 'social':
      return <SocialControls {...props} />
  }
}

type BreadcrumbProps = {
  trail: MailNode[]
  onSelect: (id: string | null) => void
}

function Breadcrumb({ trail, onSelect }: BreadcrumbProps) {
  const crumb =
    'cursor-pointer rounded-sm border-0 bg-transparent px-1.5 py-0.5 text-[12.5px] text-muted-foreground hover:bg-muted'
  return (
    <div className='flex flex-wrap items-center gap-0.5 border-b border-border px-3 py-2.5 text-[12.5px]'>
      <button type='button' className={crumb} onClick={() => onSelect(null)}>
        Email
      </button>
      {trail.map((node, index) => (
        <span key={node.id} className='flex items-center gap-0.5'>
          <span className='text-subtle'>›</span>
          <button
            type='button'
            className={cn(crumb, index === trail.length - 1 && 'font-medium text-brand')}
            onClick={() => onSelect(node.id)}
          >
            {BLOCK_NAMES[node.type]}
          </button>
        </span>
      ))}
    </div>
  )
}

type BuilderRightProps = PanelProps & { selected: MailNode | null; trail: MailNode[] }

export function BuilderRight({ doc, variables, handlers, selected, trail }: BuilderRightProps) {
  if (!selected) return <DocPanel doc={doc} variables={variables} handlers={handlers} />
  return (
    <>
      <Breadcrumb trail={trail} onSelect={handlers.onSelect} />
      <div className={PANEL}>
        <h2 className={PANEL_TITLE}>{BLOCK_NAMES[selected.type]}</h2>
        <NodeControls node={selected} variables={variables} handlers={handlers} />
        <div className='mt-2 flex gap-2 border-t border-border pt-4'>
          <Button size='sm' onClick={() => handlers.onDuplicate(selected.id)}>
            <Icon d={ICON.copy} />
            Duplicate
          </Button>
          <Button size='sm' variant='outlineDanger' onClick={() => handlers.onDelete(selected.id)}>
            <Icon d={TOOL_ICONS.trash} />
            Delete
          </Button>
        </div>
      </div>
    </>
  )
}
