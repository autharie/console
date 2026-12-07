import type { Schemas } from '@/api/api.client'
import { Box, DataTable, Icon, PageHeader, Tag, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { CATEGORY_LABEL } from '@/domain/announcements/card'
import { formatShortDate } from '@/domain/shared/adapters/date'
import {
  ANNOUNCEMENT_STATE,
  audienceLabel,
  canPublish,
  canUnpublish,
} from '../../adapters/announcement'
import { EmptyRow, Mono, NameCell, Subtle } from './cells'

type Announcement = Schemas.PlatformAnnouncementView

type Props = {
  rows: Announcement[]
  hasMore: boolean
  loadingMore: boolean
  onLoadMore: () => void
  onNew: () => void
  onEdit: (announcement: Announcement) => void
  onPublish: (announcement: Announcement) => void
  onUnpublish: (announcement: Announcement) => void
  onDelete: (announcement: Announcement) => void
}

export function AnnouncementsPage(p: Props) {
  const columns: Column<Announcement>[] = [
    {
      key: 'title',
      header: 'Title',
      cell: (a) => (
        <NameCell
          name={a.title}
          sub={
            a.important ? `${CATEGORY_LABEL[a.category]} · Important` : CATEGORY_LABEL[a.category]
          }
        />
      ),
    },
    {
      key: 'state',
      header: 'State',
      cell: (a) => (
        <Tag tone={ANNOUNCEMENT_STATE[a.state].tone}>{ANNOUNCEMENT_STATE[a.state].label}</Tag>
      ),
    },
    {
      key: 'audience',
      header: 'Audience',
      hideOnMobile: true,
      cell: (a) => <Subtle>{audienceLabel(a.audience)}</Subtle>,
    },
    {
      key: 'published',
      header: 'Published',
      hideOnMobile: true,
      cell: (a) => <Subtle>{a.published_at ? formatShortDate(a.published_at) : '—'}</Subtle>,
    },
    {
      key: 'views',
      header: 'Views',
      align: 'right',
      hideOnMobile: true,
      cell: (a) => <Mono muted>{a.stats.views}</Mono>,
    },
    {
      key: 'clicks',
      header: 'Clicks',
      align: 'right',
      hideOnMobile: true,
      cell: (a) => <Mono muted>{a.stats.clicks}</Mono>,
    },
    {
      key: 'act',
      header: '',
      align: 'right',
      cell: (a) => (
        <span className='inline-flex items-center gap-1.5'>
          <Button size='sm' aria-label={`Edit ${a.title}`} onClick={() => p.onEdit(a)}>
            Edit
          </Button>
          {canPublish(a) ? (
            <Button size='sm' aria-label={`Publish ${a.title}`} onClick={() => p.onPublish(a)}>
              Publish
            </Button>
          ) : null}
          {canUnpublish(a) ? (
            <Button size='sm' aria-label={`Unpublish ${a.title}`} onClick={() => p.onUnpublish(a)}>
              Unpublish
            </Button>
          ) : null}
          <Button
            size='sm'
            variant='danger'
            aria-label={`Delete ${a.title}`}
            onClick={() => p.onDelete(a)}
          >
            Delete
          </Button>
        </span>
      ),
    },
  ]
  return (
    <>
      <PageHeader
        title='Announcements'
        description="What users see in What's new. A draft stays here until you publish it."
        actions={
          <Button variant='pri' onClick={p.onNew}>
            <Icon name='plus' />
            New announcement
          </Button>
        }
      />
      <Box>
        {p.rows.length ? (
          <DataTable
            columns={columns}
            rows={p.rows}
            rowKey={(a) => a.id}
            footer={
              p.hasMore ? (
                <div className='border-t border-border px-4 py-3 text-center'>
                  <Button onClick={p.onLoadMore} disabled={p.loadingMore}>
                    Load more
                  </Button>
                </div>
              ) : null
            }
          />
        ) : (
          <EmptyRow>No announcement yet.</EmptyRow>
        )}
      </Box>
    </>
  )
}
