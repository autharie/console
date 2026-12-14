import { Icon } from '@/components/mockup/icons'
import { Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'

import { ICON_PATHS } from '../../data/blocks'
import { DEVICES, type Device } from './devices'

type TopbarProps = {
  title: string
  dirty: boolean
  missing: number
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
  onSave: () => void
}

export function BuilderTopbar(props: TopbarProps) {
  return (
    <div className='flex flex-wrap items-center gap-2 border-b border-border bg-surface py-2 pr-4 pl-3'>
      <Button variant='ghost' size='sm-icon' aria-label='Back to the theme' onClick={props.onBack}>
        <Icon name='back' />
      </Button>
      <div className='flex min-w-0 items-center gap-2 text-sm'>
        <b className='font-medium'>{props.title}</b>
        {props.saving ? (
          <Tag tone='br'>Saving…</Tag>
        ) : props.dirty ? (
          <Tag tone='wa'>Unsaved</Tag>
        ) : (
          <Tag tone='ok'>Saved</Tag>
        )}
        {props.missing ? <Tag tone='er'>{props.missing} required missing</Tag> : null}
      </div>
      <span className='flex-1' />
      <Segmented value={props.device} onValueChange={props.onDevice} options={DEVICES} />
      <Button
        size='sm'
        variant={props.preview ? 'pri' : 'default'}
        aria-pressed={props.preview}
        onClick={props.onPreview}
      >
        <Icon d={ICON_PATHS.eye} />
        Preview
      </Button>
      <span className='flex-1' />
      <Button
        variant='ghost'
        size='sm-icon'
        aria-label='Undo'
        disabled={!props.canUndo}
        onClick={props.onUndo}
      >
        <Icon d={ICON_PATHS.undo} />
      </Button>
      <Button
        variant='ghost'
        size='sm-icon'
        aria-label='Redo'
        disabled={!props.canRedo}
        onClick={props.onRedo}
      >
        <Icon d={ICON_PATHS.redo} />
      </Button>
      <button
        type='button'
        onClick={props.onNotes}
        className='h-7 flex-none cursor-pointer rounded-md border border-dashed border-border-strong bg-transparent px-2.5 text-xs font-medium whitespace-nowrap text-subtle max-[900px]:hidden'
      >
        Notes
      </button>
      <Button size='sm' variant='pri' disabled={props.saving} onClick={props.onSave}>
        {props.saving ? 'Saving…' : 'Save'}
      </Button>
    </div>
  )
}
