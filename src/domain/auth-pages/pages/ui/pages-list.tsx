import type { ReactNode } from 'react'

import { SectionTitle, Tag } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import type { Target } from '@/lib/nav'

import { PAGE_GROUPS, PAGE_TYPES } from '../../data/page-types'
import type { AuthTheme, BlockNode, PageTypeId } from '../../types'
import { AuthPageThumb } from './auth-page'

export type PageCard = {
  id: PageTypeId
  tree: BlockNode[] | null
  saved?: boolean
  dest: Target
}

type PagesListProps = {
  theme: AuthTheme
  cards: ReadonlyArray<PageCard>
  renderSaved?: (id: PageTypeId) => ReactNode
}

export function SavedNote() {
  return (
    <div className='grid aspect-[1000/640] place-items-center px-6 text-center text-[12.5px] text-muted-foreground'>
      Your saved layout. Open the page to see and edit it.
    </div>
  )
}

export function PagesList({ theme, cards, renderSaved }: PagesListProps) {
  return (
    <>
      {PAGE_GROUPS.map((group) => (
        <section key={group}>
          <SectionTitle title={group} />
          <div className='grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4'>
            {PAGE_TYPES.filter((p) => p.group === group).map((page) => {
              const card = cards.find((c) => c.id === page.id)
              if (!card) return null
              return (
                <NavLink
                  key={page.id}
                  dest={card.dest}
                  className='block overflow-hidden rounded-lg border border-border bg-background p-0 text-left hover:border-brand'
                >
                  <div className='overflow-hidden border-b border-border bg-muted'>
                    {card.tree ? (
                      <AuthPageThumb tree={card.tree} theme={theme} width={1000} height={640} />
                    ) : (
                      renderSaved?.(card.id)
                    )}
                  </div>
                  <div className='flex items-start justify-between gap-2 p-3'>
                    <span className='grid'>
                      <b>{page.label}</b>
                      <span className='text-[12.5px]/[18px] text-muted-foreground'>
                        {page.description}
                      </span>
                    </span>
                    <span className='flex flex-none flex-col items-end gap-1'>
                      {card.saved === undefined ? null : (
                        <Tag tone={card.saved ? 'br' : undefined}>
                          {card.saved ? 'Saved' : 'Default'}
                        </Tag>
                      )}
                    </span>
                  </div>
                </NavLink>
              )
            })}
          </div>
        </section>
      ))}
    </>
  )
}
