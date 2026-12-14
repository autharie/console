import { Icon } from '@/components/mockup/icons'

import { ICON_PATHS } from '../../data/blocks'
import { typeLabel } from '../../model/tree'
import type { BlockNode } from '../../types'
import { useEditor } from './editor-context'

const toolButton =
  'grid size-6 cursor-pointer place-items-center rounded-sm border-0 bg-transparent p-0 text-primary-foreground hover:bg-white/20 [&_svg]:size-3.5'

export function BlockTools({ node }: { node: BlockNode }) {
  const editor = useEditor()
  if (!editor) return null
  const act = (run: () => void) => () => run()
  return (
    <div
      onClick={(event) => event.stopPropagation()}
      className='absolute -top-7 right-0 z-[12] flex items-center gap-px rounded-t-md bg-primary px-1 py-0.5 font-mono text-[11px] whitespace-nowrap text-primary-foreground'
    >
      <span className='pr-1.5 pl-1'>{typeLabel(node)}</span>
      <button
        type='button'
        aria-label='Drag to move'
        title='Drag to move'
        className={`${toolButton} cursor-grab touch-none`}
        onPointerDown={(event) => editor.onGripDown(node.id, node.type, event)}
      >
        <Icon d={ICON_PATHS.grip} style={{ strokeWidth: 3 }} />
      </button>
      <button
        type='button'
        aria-label='Move up'
        title='Move up'
        className={toolButton}
        onClick={act(() => editor.onMove(node.id, -1))}
      >
        <Icon d={ICON_PATHS.up} />
      </button>
      <button
        type='button'
        aria-label='Move down'
        title='Move down'
        className={toolButton}
        onClick={act(() => editor.onMove(node.id, 1))}
      >
        <Icon d={ICON_PATHS.down} />
      </button>
      <button
        type='button'
        aria-label='Duplicate'
        title='Duplicate'
        className={toolButton}
        onClick={act(() => editor.onDuplicate(node.id))}
      >
        <Icon name='copy' />
      </button>
      <button
        type='button'
        aria-label='Delete'
        title='Delete'
        className={toolButton}
        onClick={act(() => editor.onDelete(node.id))}
      >
        <Icon d={ICON_PATHS.trash} />
      </button>
    </div>
  )
}
