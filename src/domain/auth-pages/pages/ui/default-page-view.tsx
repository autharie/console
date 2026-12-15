import { Icon } from '@/components/mockup/icons'
import { NavLink } from '@/components/shell/nav-link'
import { buttonVariants } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import type { Target } from '@/lib/nav'
import { cn } from '@/lib/utils'

import type { AuthTheme, BlockNode } from '../../types'
import { BuilderCanvas } from './builder-canvas'
import { DEVICES, type Device } from './devices'

type DefaultPageViewProps = {
  label: string
  tree: BlockNode[]
  theme: AuthTheme
  device: Device
  backDest: Target
  onDevice: (device: Device) => void
}

const noop = () => undefined

export function DefaultPageView({
  label,
  tree,
  theme,
  device,
  backDest,
  onDevice,
}: DefaultPageViewProps) {
  return (
    <div className='flex h-full flex-col bg-background'>
      <div className='flex flex-wrap items-center gap-2 border-b border-border bg-surface py-2 pr-4 pl-3'>
        <NavLink
          dest={backDest}
          aria-label='Back to the default theme'
          className={cn(buttonVariants({ variant: 'ghost', size: 'sm-icon' }))}
        >
          <Icon name='back' />
        </NavLink>
        <b className='min-w-0 text-sm font-medium'>{label}</b>
        <span className='flex-1' />
        <Segmented value={device} onValueChange={onDevice} options={DEVICES} />
        <span className='flex-1' />
      </div>
      <div className='grid min-h-0 flex-1 grid-cols-1 [&>main]:min-h-0'>
        <BuilderCanvas
          tree={tree}
          theme={theme}
          device={device}
          preview
          active
          editor={null}
          onClick={noop}
        />
      </div>
    </div>
  )
}
