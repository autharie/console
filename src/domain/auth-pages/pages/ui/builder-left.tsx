import { useState, type PointerEvent as ReactPointerEvent } from 'react'

import { Icon } from '@/components/mockup/icons'
import { Segmented } from '@/components/ui/segmented'
import { cn } from '@/lib/utils'

import { BLOCK_GROUPS, BLOCK_LIBRARY, blocksOfGroup, defOf, iconPath } from '../../data/blocks'
import { PRESETS } from '../../data/presets'
import { blockLabel } from '../../model/tree'
import type { BlockNode, BlockType, NodeType, PresetDef } from '../../types'

export type LeftTab = 'blocks' | 'presets' | 'tree'

const TABS: ReadonlyArray<{ value: LeftTab; label: string }> = [
  { value: 'blocks', label: 'Blocks' },
  { value: 'presets', label: 'Presets' },
  { value: 'tree', label: 'Tree' },
]

type LeftProps = {
  tab: LeftTab
  tree: BlockNode[]
  selectedId: string | null
  onTab: (tab: LeftTab) => void
  onAdd: (type: BlockType) => void
  onPreset: (preset: PresetDef) => void
  onSelect: (id: string) => void
  onDragStart: (
    source: { type: NodeType; label: string; id?: string },
    event: ReactPointerEvent
  ) => void
}

const libraryButton =
  'flex cursor-grab touch-none flex-col items-center gap-1.5 rounded-lg border border-border bg-background px-1.5 py-3 text-[12.5px] font-medium text-muted-foreground select-none hover:border-brand hover:bg-brand-soft hover:text-brand [&_svg]:size-5'

function BlocksTab({ onAdd, onDragStart }: Pick<LeftProps, 'onAdd' | 'onDragStart'>) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  return (
    <div className='p-3 pt-0'>
      <div className='mb-1 flex h-8 items-center gap-2 rounded-md border border-border bg-background px-2.5 text-subtle focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand-soft'>
        <Icon name='search' />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder='Search blocks'
          aria-label='Search blocks'
          className='h-full w-full border-0 bg-transparent text-sm text-foreground outline-0'
        />
      </div>
      {BLOCK_GROUPS.map((group) => {
        const types = blocksOfGroup(group).filter((t) =>
          BLOCK_LIBRARY[t].label.toLowerCase().includes(needle)
        )
        if (!types.length) return null
        return (
          <div key={group}>
            <div className='mt-4 mb-2 font-mono text-xs text-subtle'>{group}</div>
            <div className='grid grid-cols-2 gap-2'>
              {types.map((type) => (
                <button
                  key={type}
                  type='button'
                  className={libraryButton}
                  onClick={() => onAdd(type)}
                  onPointerDown={(event) =>
                    onDragStart({ type, label: BLOCK_LIBRARY[type].label }, event)
                  }
                >
                  <Icon d={iconPath(BLOCK_LIBRARY[type].icon)} />
                  <span>{BLOCK_LIBRARY[type].label}</span>
                </button>
              ))}
            </div>
          </div>
        )
      })}
      <p className='mt-4 text-[12.5px] text-subtle'>
        Drag a block into a card or a container, or click it to add it after the selection.
      </p>
    </div>
  )
}

function PresetsTab({ onPreset }: Pick<LeftProps, 'onPreset'>) {
  return (
    <div className='p-3 pt-0'>
      <p className='mb-3 text-[12.5px] text-muted-foreground'>
        Ready-made cards. Clicking one adds it at the end of the page.
      </p>
      {PRESETS.map((preset) => (
        <button
          key={preset.id}
          type='button'
          onClick={() => onPreset(preset)}
          className='mb-2 grid w-full cursor-pointer gap-0.5 rounded-lg border border-border bg-background px-3 py-2.5 text-left hover:border-brand'
        >
          <b className='text-13 font-medium'>{preset.label}</b>
          <span className='text-[12.5px] text-muted-foreground'>{preset.description}</span>
        </button>
      ))}
    </div>
  )
}

type TreeRowsProps = {
  nodes: BlockNode[]
  depth: number
  selectedId: string | null
  onSelect: (id: string) => void
  onDragStart: LeftProps['onDragStart']
}

function TreeRows({ nodes, depth, selectedId, onSelect, onDragStart }: TreeRowsProps) {
  return nodes.map((node) => (
    <div key={node.id}>
      <div
        data-nid={node.id}
        role='button'
        tabIndex={0}
        onClick={() => onSelect(node.id)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onSelect(node.id)
        }}
        onPointerDown={(event) =>
          onDragStart({ type: node.type, label: blockLabel(node), id: node.id }, event)
        }
        style={{ paddingLeft: 10 + depth * 14 }}
        className={cn(
          'flex h-[30px] cursor-pointer touch-none items-center gap-2 overflow-hidden rounded-md pr-2 text-13 whitespace-nowrap text-muted-foreground select-none hover:bg-muted',
          selectedId === node.id && 'bg-brand-soft text-brand hover:bg-brand-soft'
        )}
      >
        <Icon d={iconPath(defOf(node.type).icon)} />
        <span className='overflow-hidden text-ellipsis'>{blockLabel(node)}</span>
      </div>
      {node.c ? (
        <TreeRows
          nodes={node.c}
          depth={depth + 1}
          selectedId={selectedId}
          onSelect={onSelect}
          onDragStart={onDragStart}
        />
      ) : null}
    </div>
  ))
}

export function BuilderLeft(props: LeftProps) {
  return (
    <>
      <div className='p-3'>
        <Segmented stretch value={props.tab} onValueChange={props.onTab} options={TABS} />
      </div>
      {props.tab === 'blocks' ? (
        <BlocksTab onAdd={props.onAdd} onDragStart={props.onDragStart} />
      ) : props.tab === 'presets' ? (
        <PresetsTab onPreset={props.onPreset} />
      ) : (
        <div className='p-3 pt-0'>
          {props.tree.length ? (
            <TreeRows
              nodes={props.tree}
              depth={0}
              selectedId={props.selectedId}
              onSelect={props.onSelect}
              onDragStart={props.onDragStart}
            />
          ) : (
            <p className='text-13 text-subtle'>Nothing yet.</p>
          )}
        </div>
      )}
    </>
  )
}
