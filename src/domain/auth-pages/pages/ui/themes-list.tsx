import type { ReactNode } from 'react'

import { Callout, Icon, PageHeader, Tag } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button, buttonVariants } from '@/components/ui/button'
import type { Target } from '@/lib/nav'
import { cn } from '@/lib/utils'

import { FULL_REASON, type ThemeCard } from '../../model/themes'
import type { ThemeSummary } from '../../types'

type ThemesListProps = {
  cards: ReadonlyArray<ThemeCard>
  full: boolean
  busy: boolean
  openDest: (themeId: string) => Target
  defaultDest: Target
  renderThumb: (card: ThemeCard) => ReactNode
  onNew: () => void
  onDuplicate: (theme: ThemeSummary) => void
  onActivate: (theme: ThemeSummary) => void
  onActivateDefault: () => void
  onDelete: (theme: ThemeSummary) => void
}

type CardProps = Omit<ThemesListProps, 'cards' | 'onNew'> & { card: ThemeCard }

function ThemeCardView({
  card,
  full,
  busy,
  openDest,
  defaultDest,
  renderThumb,
  onDuplicate,
  onActivate,
  onActivateDefault,
  onDelete,
}: CardProps) {
  const theme = card.theme
  const thumb = (
    <div className='overflow-hidden border-b border-border bg-muted'>{renderThumb(card)}</div>
  )
  return (
    <div className='flex flex-col overflow-hidden rounded-lg border border-border bg-background'>
      <NavLink
        dest={theme ? openDest(theme.id) : defaultDest}
        aria-label={`Open ${card.name}`}
        className='block hover:opacity-90'
      >
        {thumb}
      </NavLink>
      <div className='grid gap-1 p-3'>
        <div className='flex flex-wrap items-center gap-1.5'>
          <b className='mr-auto [overflow-wrap:anywhere]'>{card.name}</b>
          {card.tags.map((tag) => (
            <Tag key={tag} tone={tag === 'Live' ? 'ok' : undefined}>
              {tag}
            </Tag>
          ))}
        </div>
        {card.summary ? (
          <span className='text-[12.5px]/[18px] text-muted-foreground'>{card.summary}</span>
        ) : null}
        {card.actions.length ? (
          <div className='mt-2 flex flex-wrap gap-1.5'>
            {!theme && card.actions.includes('view') ? (
              <NavLink dest={defaultDest} className={cn(buttonVariants({ size: 'sm' }))}>
                View
              </NavLink>
            ) : null}
            {theme && card.actions.includes('edit') ? (
              <NavLink dest={openDest(theme.id)} className={cn(buttonVariants({ size: 'sm' }))}>
                Edit
              </NavLink>
            ) : null}
            {theme && card.actions.includes('duplicate') ? (
              <Button
                size='sm'
                disabled={full || busy}
                title={full ? FULL_REASON : undefined}
                onClick={() => onDuplicate(theme)}
              >
                Duplicate
              </Button>
            ) : null}
            {card.actions.includes('activate') ? (
              <Button
                size='sm'
                variant='pri'
                disabled={busy}
                onClick={() => (theme ? onActivate(theme) : onActivateDefault())}
              >
                Activate
              </Button>
            ) : null}
            {theme && card.actions.includes('delete') ? (
              <Button
                size='sm'
                variant='outlineDanger'
                disabled={busy}
                onClick={() => onDelete(theme)}
              >
                Delete
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function ThemesList({ cards, onNew, ...rest }: ThemesListProps) {
  return (
    <>
      <PageHeader
        title='Themes'
        description='A theme is a full set of authentication pages and their appearance. One theme is live at a time.'
      />
      {rest.full ? (
        <Callout tone='neutral' icon='info' className='mb-5'>
          {FULL_REASON}
        </Callout>
      ) : null}
      <div className='grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4'>
        {cards.map((card) => (
          <ThemeCardView key={card.themeId ?? 'default'} card={card} {...rest} />
        ))}
        <button
          type='button'
          disabled={rest.full}
          title={rest.full ? FULL_REASON : undefined}
          onClick={onNew}
          className='focus-ring grid min-h-[240px] cursor-pointer place-content-center justify-items-center gap-1.5 rounded-lg border border-dashed border-border-strong bg-transparent p-4 text-13 font-medium text-muted-foreground hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-border-strong disabled:hover:text-muted-foreground'
        >
          <Icon name='plus' className='size-5' />
          New theme
        </button>
      </div>
    </>
  )
}
