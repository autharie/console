import { useId, type KeyboardEvent, type ReactNode } from 'react'

import { Callout, Icon, Tag } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button, buttonVariants } from '@/components/ui/button'
import type { Target } from '@/lib/nav'
import { cn } from '@/lib/utils'

import { FULL_REASON, THEME_TABS, type ThemeTab } from '../../model/themes'

const TAB_LABELS: Record<ThemeTab, string> = { pages: 'Pages', appearance: 'Appearance' }

const LIVE_DELETE = 'The live theme cannot be deleted.'

type ThemeHeaderProps = {
  name: string
  live: boolean
  summary: string
  full: boolean
  busy: boolean
  backDest: Target
  tab: ThemeTab
  onTab: (tab: ThemeTab) => void
  onRename: () => void
  onDuplicate: () => void
  onActivate: () => void
  onDelete: () => void
  children: ReactNode
}

export function ThemeHeader({
  name,
  live,
  summary,
  full,
  busy,
  backDest,
  tab,
  onTab,
  onRename,
  onDuplicate,
  onActivate,
  onDelete,
  children,
}: ThemeHeaderProps) {
  const id = useId()
  const tabId = (key: ThemeTab) => `${id}-tab-${key}`
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const index = THEME_TABS.indexOf(tab)
    const step = event.key === 'ArrowRight' ? 1 : -1
    const next = THEME_TABS[(index + step + THEME_TABS.length) % THEME_TABS.length]
    onTab(next)
    document.getElementById(tabId(next))?.focus()
  }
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
        <div className='min-w-0'>
          <div className='flex flex-wrap items-center gap-2'>
            <h1 className='text-xl/7 font-medium [overflow-wrap:anywhere]'>{name}</h1>
            <Button variant='ghost' size='sm-icon' aria-label='Rename' onClick={onRename}>
              <Icon name='pen' />
            </Button>
            {live ? <Tag tone='ok'>Live</Tag> : null}
          </div>
          <p className='mt-1 text-13 text-muted-foreground'>{summary}</p>
        </div>
        <div className='ml-auto flex flex-wrap gap-2 max-sm:ml-0'>
          <Button
            disabled={full || busy}
            title={full ? FULL_REASON : undefined}
            onClick={onDuplicate}
          >
            Duplicate
          </Button>
          {live ? (
            <Button variant='pri' disabled>
              Live
            </Button>
          ) : (
            <Button variant='pri' disabled={busy} onClick={onActivate}>
              Activate
            </Button>
          )}
          <Button
            variant='outlineDanger'
            disabled={live || busy}
            title={live ? LIVE_DELETE : undefined}
            onClick={onDelete}
          >
            Delete
          </Button>
        </div>
      </div>
      {live ? (
        <Callout tone='wa' icon='tri' className='mb-5'>
          This theme is live. Every change you save shows to your users right away. Duplicate it to
          work on a copy.
        </Callout>
      ) : null}
      <div
        role='tablist'
        aria-label='Theme sections'
        onKeyDown={move}
        className='flex gap-6 overflow-x-auto border-b border-border'
      >
        {THEME_TABS.map((key) => {
          const on = key === tab
          return (
            <button
              key={key}
              id={tabId(key)}
              role='tab'
              type='button'
              aria-selected={on}
              aria-controls={`${id}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => onTab(key)}
              className={cn(
                'focus-ring -mb-px inline-flex h-11 cursor-pointer items-center border-0 border-b-2 bg-transparent px-0.5 text-[13.5px] whitespace-nowrap',
                on
                  ? 'border-brand font-medium text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {TAB_LABELS[key]}
            </button>
          )
        })}
      </div>
      <div id={`${id}-panel`} role='tabpanel' aria-labelledby={tabId(tab)} className='mt-5'>
        {children}
      </div>
    </>
  )
}
