import { Icon, ICON } from '@/components/mockup/icons'
import { Tag } from '@/components/mockup/status'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'

import { TOOL_ICONS } from '../../data/builder-constants'
import type { Device } from '../../types'

const DEVICES = [
  { value: 'desktop', label: 'Desktop' },
  { value: 'tablet', label: 'Tablet' },
  { value: 'mobile', label: 'Mobile' },
] as const

type BuilderTopBarProps = {
  name: string
  dirty: boolean
  device: Device
  preview: boolean
  canUndo: boolean
  canRedo: boolean
  saving: boolean
  onBack: () => void
  onDevice: (device: Device) => void
  onPreview: () => void
  onUndo: () => void
  onRedo: () => void
  onNotes: () => void
  onTest: () => void
  onSave: () => void
}

export function BuilderTopBar({
  name,
  dirty,
  device,
  preview,
  canUndo,
  canRedo,
  saving,
  onBack,
  onDevice,
  onPreview,
  onUndo,
  onRedo,
  onNotes,
  onTest,
  onSave,
}: BuilderTopBarProps) {
  return (
    <div className='flex flex-wrap items-center gap-2 border-b border-border bg-surface py-2 pr-4 pl-3'>
      <Button variant='ghost' size='sm-icon' aria-label='Back to templates' onClick={onBack}>
        <Icon d={ICON.back} />
      </Button>
      <div className='flex min-w-0 items-center gap-2 text-sm'>
        <b className='font-medium'>{name}</b>
        {dirty ? <Tag tone='wa'>Unsaved</Tag> : <Tag tone='ok'>Saved</Tag>}
      </div>
      <span className='flex-1' />
      <Segmented value={device} onValueChange={onDevice} options={DEVICES} />
      <Button
        size='sm'
        variant={preview ? 'pri' : 'default'}
        aria-pressed={preview}
        onClick={onPreview}
      >
        <Icon d={TOOL_ICONS.eye} />
        Preview
      </Button>
      <span className='flex-1' />
      <Button
        variant='ghost'
        size='sm-icon'
        aria-label='Undo'
        title='Undo'
        disabled={!canUndo}
        onClick={onUndo}
      >
        <Icon d={TOOL_ICONS.undo} />
      </Button>
      <Button
        variant='ghost'
        size='sm-icon'
        aria-label='Redo'
        title='Redo'
        disabled={!canRedo}
        onClick={onRedo}
      >
        <Icon d={TOOL_ICONS.redo} />
      </Button>
      <button
        type='button'
        onClick={onNotes}
        className='h-7 flex-none cursor-pointer rounded-md border border-dashed border-border-strong bg-transparent px-2.5 text-xs font-medium whitespace-nowrap text-subtle hover:border-brand-container hover:text-brand max-[900px]:hidden'
      >
        Notes
      </button>
      <Button size='sm' onClick={onTest}>
        Send test
      </Button>
      <Button size='sm' variant='pri' disabled={saving} onClick={onSave}>
        Save
      </Button>
    </div>
  )
}
