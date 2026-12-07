import type { Schemas } from '@/api/api.client'
import { EmptyState } from '@/components/mockup'
import { SheetFrame } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { formatShortDate } from '@/domain/shared/adapters/date'
import { isHttpsUrl } from '../../form'

type Props = {
  rows: Schemas.AnnouncementView[] | undefined
  isLoading: boolean
  error: Error | null
  hasMore: boolean
  loadingMore: boolean
  onLoadMore: () => void
  onRetry: () => void
}

function Item({ announcement }: { announcement: Schemas.AnnouncementView }) {
  const { title, body, link, published_at, created_at } = announcement
  return (
    <article className='border-b border-border py-4 first:pt-0 last:border-b-0'>
      <div className='flex items-baseline gap-3'>
        <h3 className='m-0 flex-1 text-[15px] font-medium'>{title}</h3>
        <time className='font-mono text-xs whitespace-nowrap text-subtle'>
          {formatShortDate(published_at ?? created_at)}
        </time>
      </div>
      <p className='mt-1.5 mb-0 text-[13.5px] whitespace-pre-line text-muted-foreground'>{body}</p>
      {link && isHttpsUrl(link) ? (
        <a
          href={link}
          target='_blank'
          rel='noreferrer noopener'
          className='mt-2 inline-block text-13 font-medium text-brand hover:underline'
        >
          Learn more
        </a>
      ) : null}
    </article>
  )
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
        <>
          {p.rows.map((announcement) => (
            <Item key={announcement.id} announcement={announcement} />
          ))}
          {p.hasMore ? (
            <div className='pt-4 text-center'>
              <Button onClick={p.onLoadMore} disabled={p.loadingMore}>
                Load more
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState>Nothing new yet.</EmptyState>
      )}
    </SheetFrame>
  )
}
