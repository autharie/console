import type { MouseEvent, Ref } from 'react'

import { cn } from '@/lib/utils'

import type { AuthTheme, BlockNode, VerticalAlign } from '../../types'
import { AuthPage } from './auth-page'
import type { Device } from './devices'
import { EditorContext, type EditorBindings } from './editor-context'

const FRAME_WIDTH: Record<Device, string> = {
  desktop: '',
  tablet: 'max-w-[768px]',
  mobile: 'max-w-[390px]',
}

type CanvasProps = {
  tree: BlockNode[]
  theme: AuthTheme
  verticalAlign: VerticalAlign
  device: Device
  preview: boolean
  active: boolean
  editor: EditorBindings | null
  ref?: Ref<HTMLElement>
  onClick: (event: MouseEvent<HTMLElement>) => void
}

export function BuilderCanvas({
  tree,
  theme,
  verticalAlign,
  device,
  preview,
  active,
  editor,
  ref,
  onClick,
}: CanvasProps) {
  return (
    <main
      ref={ref}
      onClick={onClick}
      className={cn('relative overflow-auto bg-muted', !active && 'max-[900px]:hidden')}
    >
      <div className='flex min-h-full items-stretch justify-center p-6'>
        <div
          data-dev={device}
          className={cn(
            'flex min-h-[640px] w-full rounded-[10px] shadow-[0_0_0_1px_var(--border)]',
            FRAME_WIDTH[device]
          )}
        >
          <EditorContext.Provider value={preview ? null : editor}>
            <AuthPage
              tree={tree}
              theme={theme}
              verticalAlign={verticalAlign}
              hideErrors={preview}
            />
          </EditorContext.Provider>
        </div>
      </div>
    </main>
  )
}
