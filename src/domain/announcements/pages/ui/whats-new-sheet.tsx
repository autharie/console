import type { MouseEvent } from 'react'

import { EmptyState } from '@/components/mockup'
import { SheetFrame } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

import type { CardAction, CardContent } from '../../card'
import { AnnouncementCard } from './announcement-card'

export type WhatsNewRow = { id: string; content: CardContent }

type Props = {
  rows: WhatsNewRow[] | undefined
  isLoading: boolean
  error: Error | null
  hasMore: boolean
  loadingMore: boolean
  onLoadMore: () => void
  onRetry: () => void
  onAction: (id: string, action: CardAction, event: MouseEvent<HTMLAnchorElement>) => void
}

export function WhatsNewSheet(p: Props) {
  return (
    <SheetFrame title="What's new">
      {p.error ? (
        <EmptyState>
          <p className='m-0 mb-3'>Could not load what&apos;s new</p>
          <Button onClick={p.onRetry}>Retry</Button>
        </EmptyState>
      ) : p.isLoading || !p.rows ? (
        <div className='flex justify-center py-10'>
          <Spinner />
        </div>
      ) : p.rows.length ? (
        <div className='grid gap-4'>
          {p.rows.map((row) => (
            <AnnouncementCard
              key={row.id}
              content={row.content}
              onAction={(action, event) => p.onAction(row.id, action, event)}
            />
          ))}
          {p.hasMore ? (
            <div className='text-center'>
              <Button onClick={p.onLoadMore} disabled={p.loadingMore}>
                Load more
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <EmptyState>Nothing new yet.</EmptyState>
      )}
    </SheetFrame>
  )
}
