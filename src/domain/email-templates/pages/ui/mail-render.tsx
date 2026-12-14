import type { CSSProperties, ReactNode } from 'react'

import { Icon, ICON } from '@/components/mockup/icons'
import { cn } from '@/lib/utils'

import { BLOCK_ICONS, DEFAULT_ACCENT, NETWORKS, TOOL_ICONS } from '../../data/builder-constants'
import {
  readAlign,
  readColour,
  readDividerStyle,
  readNumber,
  readText,
  readVerticalAlign,
} from '../../model/node-props'
import { blockName, sanitiseHtml, substitute } from '../../model/text'
import type { MailNode } from '../../types'
import type { RenderContext, ToolAction } from './render-context'
import { RichText } from './rich-text'

const NODE_BASE =
  'relative [&:hover:not(:has([data-nid]:hover))]:outline-1 [&:hover:not(:has([data-nid]:hover))]:outline-dashed [&:hover:not(:has([data-nid]:hover))]:outline-brand [&:hover:not(:has([data-nid]:hover))]:-outline-offset-1'
const NODE_SELECTED = 'outline-2! outline-solid! outline-brand! -outline-offset-2!'

const VERTICAL: Record<string, string> = {
  top: 'flex-start',
  middle: 'center',
  bottom: 'flex-end',
}

const imageSource = (value: string) => (/^https:\/\//i.test(value) ? value : null)

type ToolsProps = { node: MailNode; ctx: RenderContext }

const TOOL_BUTTON =
  'grid size-6 cursor-pointer place-items-center rounded-sm border-0 bg-transparent p-0 text-primary-foreground hover:bg-primary-foreground/20'

function Tools({ node, ctx }: ToolsProps) {
  const act = (action: ToolAction) => (
    <button
      key={action}
      type='button'
      className={TOOL_BUTTON}
      aria-label={TOOL_LABELS[action].label}
      title={TOOL_LABELS[action].label}
      onClick={(event) => {
        event.stopPropagation()
        ctx.onToolAction(action, node.id)
      }}
    >
      <Icon d={TOOL_LABELS[action].icon} className='size-3.5' />
    </button>
  )
  return (
    <div className='absolute -top-7 right-0 z-12 flex items-center gap-px rounded-t-md bg-primary px-1 py-0.5 font-mono text-[11px] whitespace-nowrap text-primary-foreground'>
      <span className='pr-1.5 pl-1'>{blockName(node)}</span>
      <button
        type='button'
        data-grip={node.id}
        className={cn(TOOL_BUTTON, 'cursor-grab touch-none')}
        aria-label='Drag to move'
        title='Drag to move'
      >
        <Icon d={TOOL_ICONS.grip} className='size-3.5' style={{ strokeWidth: 3 }} />
      </button>
      {act('up')}
      {act('down')}
      {act('dup')}
      {act('del')}
    </div>
  )
}

const TOOL_LABELS: Record<ToolAction, { label: string; icon: string }> = {
  up: { label: 'Move up', icon: TOOL_ICONS.up },
  down: { label: 'Move down', icon: TOOL_ICONS.down },
  dup: { label: 'Duplicate', icon: ICON.copy },
  del: { label: 'Delete', icon: TOOL_ICONS.trash },
}

type BlockProps = {
  node: MailNode
  ctx: RenderContext
  style: CSSProperties
  children: ReactNode
  spacer?: boolean
}

function Block({ node, ctx, style, children, spacer }: BlockProps) {
  const selected = ctx.editing && ctx.selectedId === node.id
  return (
    <div
      data-role='blk'
      data-nid={ctx.editing ? node.id : undefined}
      className={cn(
        ctx.editing && NODE_BASE,
        selected && NODE_SELECTED,
        ctx.editing &&
          spacer &&
          'bg-[repeating-linear-gradient(135deg,transparent_0_6px,color-mix(in_oklab,var(--color-brand)_9%,transparent)_6px_12px)]'
      )}
      style={style}
    >
      {selected ? <Tools node={node} ctx={ctx} /> : null}
      {children}
    </div>
  )
}

function TextBlock({ node, ctx }: { node: MailNode; ctx: RenderContext }) {
  const p = node.p
  const selected = ctx.editing && ctx.selectedId === node.id
  const html = ctx.editing ? (node.html ?? '') : substitute(node.html ?? '')
  const textStyle: CSSProperties = {
    fontSize: `${readNumber(p.fs, 15, 8, 60)}px`,
    color: readColour(p.color, '#221F27'),
    textAlign: readAlign(p.align),
    lineHeight: readNumber(p.lh, 1.6, 1, 3),
    fontWeight: readNumber(p.fw, 400, 100, 900),
  }
  return (
    <Block
      node={node}
      ctx={ctx}
      style={{
        padding: `${readNumber(p.py, 0, 0, 80)}px ${readNumber(p.px, 0, 0, 60)}px`,
      }}
    >
      <RichText
        html={html}
        editable={selected}
        style={textStyle}
        sanitise={sanitiseHtml}
        onChange={(next) => ctx.onHtml(node.id, next)}
      />
    </Block>
  )
}

function ImageBlock({ node, ctx }: { node: MailNode; ctx: RenderContext }) {
  const p = node.p
  const source = imageSource(readText(p.src))
  return (
    <Block
      node={node}
      ctx={ctx}
      style={{
        padding: `${readNumber(p.py, 0, 0, 80)}px ${readNumber(p.px, 0, 0, 60)}px`,
        textAlign: readAlign(p.align),
      }}
    >
      {source ? (
        <img
          src={source}
          alt={readText(p.alt)}
          className='inline-block h-auto max-w-full align-top'
          style={{
            width: `${readNumber(p.w, 120, 8, 600)}px`,
            borderRadius: `${readNumber(p.r, 0, 0, 80)}px`,
          }}
        />
      ) : (
        <div
          className='inline-grid h-16 max-w-full place-items-center rounded-md border border-dashed border-border-strong font-[Roboto,sans-serif] text-[12.5px] text-subtle'
          style={{ width: `${readNumber(p.w, 120, 8, 600)}px` }}
        >
          <Icon d={BLOCK_ICONS.image} className='size-5' />
        </div>
      )}
    </Block>
  )
}

function ButtonBlock({ node, ctx }: { node: MailNode; ctx: RenderContext }) {
  const p = node.p
  const label = readText(p.label)
  return (
    <Block
      node={node}
      ctx={ctx}
      style={{ padding: `${readNumber(p.py, 6, 0, 60)}px 0`, textAlign: readAlign(p.align) }}
    >
      <a
        href='#'
        className='text-center leading-[1.3] font-medium no-underline'
        style={{
          display: p.full ? 'block' : 'inline-block',
          background: readColour(p.bg, DEFAULT_ACCENT),
          color: readColour(p.color, '#FFFFFF'),
          borderRadius: `${readNumber(p.r, 6, 0, 40)}px`,
          fontSize: `${readNumber(p.fs, 15, 8, 40)}px`,
          padding: `${readNumber(p.ipy, 12, 0, 40)}px ${readNumber(p.ipx, 24, 0, 80)}px`,
        }}
      >
        {ctx.editing ? label : substitute(label)}
      </a>
    </Block>
  )
}

function DividerBlock({ node, ctx }: { node: MailNode; ctx: RenderContext }) {
  const p = node.p
  return (
    <Block node={node} ctx={ctx} style={{ padding: `${readNumber(p.py, 12, 0, 60)}px 0` }}>
      <div
        className='mx-auto'
        style={{
          borderTop: `${readNumber(p.th, 1, 1, 10)}px ${readDividerStyle(p.style)} ${readColour(p.color, '#E2DFE6')}`,
          width: `${readNumber(p.w, 100, 5, 100)}%`,
        }}
      />
    </Block>
  )
}

function SocialBlock({ node, ctx }: { node: MailNode; ctx: RenderContext }) {
  const p = node.p
  const size = readNumber(p.size, 30, 16, 60)
  return (
    <Block
      node={node}
      ctx={ctx}
      style={{ padding: `${readNumber(p.py, 8, 0, 60)}px 0`, textAlign: readAlign(p.align) }}
    >
      {(node.nets ?? []).map((network) => (
        <span
          key={network}
          className='mx-1 inline-grid place-items-center rounded-full font-[Roboto,sans-serif] font-medium text-white'
          style={{
            width: `${size}px`,
            height: `${size}px`,
            background: readColour(p.color, DEFAULT_ACCENT),
            fontSize: `${Math.round(size * 0.38)}px`,
          }}
        >
          {NETWORKS[network]}
        </span>
      ))}
    </Block>
  )
}

type Level = 'sec' | 'col' | 'blk'

function Foreign({ node, ctx, level }: { node: MailNode; ctx: RenderContext; level: Level }) {
  const selected = ctx.editing && ctx.selectedId === node.id
  return (
    <div
      data-role={level}
      data-nid={ctx.editing ? node.id : undefined}
      className={cn(
        level === 'col' && 'min-w-0 flex-[1_1_0]',
        ctx.editing && NODE_BASE,
        selected && NODE_SELECTED
      )}
    >
      {selected ? <Tools node={node} ctx={ctx} /> : null}
      <div className='m-1 flex min-h-12 items-center gap-2 rounded-md border border-dashed border-border-strong bg-background px-3 font-[Roboto,sans-serif] text-[12.5px] text-subtle'>
        <Icon d={BLOCK_ICONS.foreign} className='size-4 shrink-0' />
        <span className='truncate font-mono'>{blockName(node)}</span>
      </div>
    </div>
  )
}

function Column({ node, ctx }: { node: MailNode; ctx: RenderContext }) {
  const p = node.p
  const selected = ctx.editing && ctx.selectedId === node.id
  const children = node.c ?? []
  return (
    <div
      data-role='col'
      data-nid={ctx.editing ? node.id : undefined}
      className={cn(
        'min-w-0 flex-[1_1_0] group-data-[dev=mobile]/mail:self-stretch!',
        ctx.editing && NODE_BASE,
        selected && NODE_SELECTED
      )}
      style={{
        background: p.bg ? readColour(p.bg, 'transparent') : undefined,
        alignSelf: VERTICAL[readVerticalAlign(p.va)],
        padding: `${readNumber(p.py, 0, 0, 80)}px ${readNumber(p.px, 0, 0, 60)}px`,
      }}
    >
      {selected ? <Tools node={node} ctx={ctx} /> : null}
      {children.length ? (
        children.map((child) => <MailNodeView key={child.id} node={child} ctx={ctx} level='blk' />)
      ) : ctx.editing ? (
        <div className='m-1 grid min-h-14 place-items-center rounded-md border border-dashed border-border-strong font-[Roboto,sans-serif] text-[12.5px] text-subtle'>
          Drop a block here
        </div>
      ) : null}
    </div>
  )
}

function Section({ node, ctx }: { node: MailNode; ctx: RenderContext }) {
  const p = node.p
  const selected = ctx.editing && ctx.selectedId === node.id
  return (
    <div
      data-role='sec'
      data-nid={ctx.editing ? node.id : undefined}
      className={cn(ctx.editing && NODE_BASE, selected && NODE_SELECTED)}
      style={{
        background: readColour(p.bg, '#FFFFFF'),
        borderRadius: `${readNumber(p.r, 0, 0, 40)}px`,
        padding: `${readNumber(p.py, 0, 0, 120)}px ${readNumber(p.px, 0, 0, 80)}px`,
      }}
    >
      {selected ? <Tools node={node} ctx={ctx} /> : null}
      <div
        data-role='cols'
        className='flex items-start group-data-[dev=mobile]/mail:flex-col group-data-[dev=mobile]/mail:items-stretch'
      >
        {(node.c ?? []).map((column) => (
          <MailNodeView key={column.id} node={column} ctx={ctx} level='col' />
        ))}
      </div>
    </div>
  )
}

type MailNodeViewProps = { node: MailNode; ctx: RenderContext; level?: Level }

export function MailNodeView({ node, ctx, level = 'sec' }: MailNodeViewProps) {
  switch (node.type) {
    case 'foreign':
      return <Foreign node={node} ctx={ctx} level={level} />
    case 'section':
      return <Section node={node} ctx={ctx} />
    case 'column':
      return <Column node={node} ctx={ctx} />
    case 'text':
      return <TextBlock node={node} ctx={ctx} />
    case 'image':
      return <ImageBlock node={node} ctx={ctx} />
    case 'button':
      return <ButtonBlock node={node} ctx={ctx} />
    case 'divider':
      return <DividerBlock node={node} ctx={ctx} />
    case 'spacer':
      return (
        <Block
          node={node}
          ctx={ctx}
          spacer
          style={{ height: `${readNumber(node.p.h, 24, 2, 160)}px` }}
        >
          {null}
        </Block>
      )
    case 'social':
      return <SocialBlock node={node} ctx={ctx} />
  }
}
