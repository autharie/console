import { Icon } from '@/components/mockup/icons'
import { Segmented } from '@/components/ui/segmented'
import { cn } from '@/lib/utils'

import {
  BLOCK_ICONS,
  BLOCK_NAMES,
  CONTENT_BLOCKS,
  LAYOUT_BLOCKS,
  READY_SECTIONS,
} from '../../data/builder-constants'
import { readColour } from '../../model/node-props'
import { nodeLabel } from '../../model/text'
import type { LeftTab, MailDoc, MailNode, NewKind, NodeType } from '../../types'
import { MailNodeView } from './mail-render'
import { PREVIEW_CONTEXT } from './render-context'

const TABS = [
  { value: 'blocks', label: 'Blocks' },
  { value: 'presets', label: 'Presets' },
  { value: 'tree', label: 'Tree' },
] as const

const LIB_ITEM =
  'flex cursor-grab touch-none select-none flex-col items-center gap-1.5 rounded-lg border border-border bg-background px-1.5 py-3 text-[12.5px] font-medium text-muted-foreground hover:border-brand hover:bg-brand-soft hover:text-brand'

const GROUP_LABEL = 'mt-4 mb-2 font-mono text-xs text-subtle'

type LibraryItemProps = {
  kind: NewKind
  icon: string
  label: string
  onAdd: (kind: NewKind) => void
}

function LibraryItem({ kind, icon, label, onAdd }: LibraryItemProps) {
  return (
    <button
      type='button'
      data-drag-new={kind}
      data-label={label}
      className={LIB_ITEM}
      onClick={() => onAdd(kind)}
    >
      <Icon d={icon} className='size-5' />
      <span>{label}</span>
    </button>
  )
}

function BlockLibrary({ onAdd }: { onAdd: (kind: NewKind) => void }) {
  const block = (type: NodeType) => (
    <LibraryItem
      key={type}
      kind={type}
      icon={BLOCK_ICONS[type]}
      label={BLOCK_NAMES[type]}
      onAdd={onAdd}
    />
  )
  return (
    <div className='p-3 pt-0'>
      <div className={GROUP_LABEL}>Layout</div>
      <div className='grid grid-cols-2 gap-2'>{LAYOUT_BLOCKS.map(block)}</div>
      <div className={GROUP_LABEL}>Content</div>
      <div className='grid grid-cols-2 gap-2'>{CONTENT_BLOCKS.map(block)}</div>
      <div className={GROUP_LABEL}>Ready-made sections</div>
      <div className='grid grid-cols-2 gap-2'>
        {READY_SECTIONS.map((section) => (
          <LibraryItem
            key={section.key}
            kind={`sec:${section.key}`}
            icon={BLOCK_ICONS.section}
            label={section.label}
            onAdd={onAdd}
          />
        ))}
      </div>
      <p className='mt-4 text-[12.5px] text-subtle'>
        Drag a block onto the email, or click it to add it after the selection.
      </p>
    </div>
  )
}

export type PresetCard = { id: string; name: string; doc: MailDoc }

function PresetList({
  presets,
  onPreset,
}: {
  presets: PresetCard[]
  onPreset: (id: string) => void
}) {
  return (
    <div className='p-3 pt-0'>
      <p className='mb-3 text-[12.5px] text-muted-foreground'>
        Start from one of the standard emails. It replaces the current layout.
      </p>
      {presets.map((preset) => (
        <button
          key={preset.id}
          type='button'
          onClick={() => onPreset(preset.id)}
          className='mb-2.5 block w-full cursor-pointer overflow-hidden rounded-lg border border-border bg-background p-0 text-left hover:border-brand'
        >
          <div
            className='pointer-events-none relative h-[190px] overflow-hidden border-b border-border'
            style={{ background: readColour(preset.doc.bg, '#F4F2F5') }}
          >
            <div className='absolute top-0 left-2.5 w-[600px] origin-top-left scale-[.36] p-4'>
              <div data-dev='desktop' className='group/mail w-[568px]' style={{ color: '#221F27' }}>
                {preset.doc.root.map((section) => (
                  <MailNodeView key={section.id} node={section} ctx={PREVIEW_CONTEXT} />
                ))}
              </div>
            </div>
          </div>
          <div className='px-3 py-2.5 text-13 font-medium'>{preset.name}</div>
        </button>
      ))}
    </div>
  )
}

type TreeProps = {
  nodes: MailNode[]
  depth: number
  selectedId: string | null
  onSelect: (id: string) => void
}

function TreeRows({ nodes, depth, selectedId, onSelect }: TreeProps) {
  return nodes.map((node) => (
    <div key={node.id}>
      <div
        data-drag-move={node.id}
        onClick={() => onSelect(node.id)}
        className={cn(
          'flex h-[30px] cursor-pointer items-center gap-2 overflow-hidden rounded-md pr-2 text-13 whitespace-nowrap text-muted-foreground select-none hover:bg-muted',
          selectedId === node.id && 'bg-brand-soft text-brand hover:bg-brand-soft'
        )}
        style={{ paddingLeft: `${10 + depth * 14}px` }}
      >
        <Icon d={BLOCK_ICONS[node.type]} className='size-4 shrink-0' />
        <span className='overflow-hidden text-ellipsis'>{nodeLabel(node)}</span>
      </div>
      {node.c ? (
        <TreeRows nodes={node.c} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />
      ) : null}
    </div>
  ))
}

function Tree({
  nodes,
  selectedId,
  onSelect,
}: {
  nodes: MailNode[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  return (
    <div className='p-3 pt-0'>
      {nodes.length ? (
        <TreeRows nodes={nodes} depth={0} selectedId={selectedId} onSelect={onSelect} />
      ) : (
        <p className='text-13 text-subtle'>Nothing yet.</p>
      )}
    </div>
  )
}

type BuilderLeftProps = {
  tab: LeftTab
  onTab: (tab: LeftTab) => void
  doc: MailDoc
  selectedId: string | null
  presets: PresetCard[]
  onSelect: (id: string) => void
  onPreset: (id: string) => void
  onAdd: (kind: NewKind) => void
}

export function BuilderLeft({
  tab,
  onTab,
  doc,
  selectedId,
  presets,
  onSelect,
  onPreset,
  onAdd,
}: BuilderLeftProps) {
  return (
    <>
      <div className='p-3'>
        <Segmented stretch value={tab} onValueChange={onTab} options={TABS} />
      </div>
      {tab === 'blocks' ? <BlockLibrary onAdd={onAdd} /> : null}
      {tab === 'presets' ? <PresetList presets={presets} onPreset={onPreset} /> : null}
      {tab === 'tree' ? (
        <Tree nodes={doc.root} selectedId={selectedId} onSelect={onSelect} />
      ) : null}
    </>
  )
}
