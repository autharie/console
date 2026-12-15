import type { ReactNode } from 'react'

import { Callout, Icon, Tag } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button, buttonVariants } from '@/components/ui/button'
import type { Target } from '@/lib/nav'
import { cn } from '@/lib/utils'

import { DEFAULT_THEME_LABEL } from '../../model/themes'

export const DEFAULT_NOTE =
  "These are the default page models. FerrisKey's own built-in pages look different in places. Create a theme to change them."

type DefaultThemeViewProps = {
  live: boolean
  busy: boolean
  backDest: Target
  onActivate: () => void
  children: ReactNode
}

export function DefaultThemeView({
  live,
  busy,
  backDest,
  onActivate,
  children,
}: DefaultThemeViewProps) {
  return (
    <>
      <NavLink
        dest={backDest}
        className={cn(buttonVariants({ variant: 'link' }), 'text-muted-foreground')}
      >
        <Icon name='back' className='size-4' />
        Themes
      </NavLink>
      <div className='mt-3 mb-5 flex flex-wrap items-start gap-4'>
        <div className='flex min-w-0 flex-wrap items-center gap-2'>
          <h1 className='text-xl/7 font-medium [overflow-wrap:anywhere]'>{DEFAULT_THEME_LABEL}</h1>
          <Tag>Built-in</Tag>
          {live ? <Tag tone='ok'>Live</Tag> : null}
        </div>
        {live ? null : (
          <div className='ml-auto flex flex-wrap gap-2 max-sm:ml-0'>
            <Button variant='pri' disabled={busy} onClick={onActivate}>
              Activate
            </Button>
          </div>
        )}
      </div>
      <Callout tone='neutral' icon='info' className='mb-5'>
        {DEFAULT_NOTE}
      </Callout>
      {children}
    </>
  )
}
