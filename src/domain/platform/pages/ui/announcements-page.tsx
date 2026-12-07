import type { Schemas } from '@/api/api.client'
import { Box, DataTable, Icon, PageHeader, Tag, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { formatShortDate } from '@/domain/shared/adapters/date'
import { EmptyRow, NameCell, Subtle } from './cells'

type Props = {
  rows: Schemas.AnnouncementView[]
  hasMore: boolean
  loadingMore: boolean
  onLoadMore: () => void
  onNew: () => void
  onEdit: (announcement: Schemas.AnnouncementView) => void
  onPublish: (announcement: Schemas.AnnouncementView) => void
  onDelete: (announcement: Schemas.AnnouncementView) => void
}

const StatusTag = ({ status }: { status: Schemas.AnnouncementStatus }) =>
  status === 'published' ? <Tag tone='ok'>Published</Tag> : <Tag>Draft</Tag>

export function AnnouncementsPage(p: Props) {
  const columns: Column<Schemas.AnnouncementView>[] = [
    { key: 'title', header: 'Title', cell: (a) => <NameCell name={a.title} /> },
    { key: 'status', header: 'Status', cell: (a) => <StatusTag status={a.status} /> },
    {
      key: 'published',
      header: 'Published',
      hideOnMobile: true,
      cell: (a) => <Subtle>{a.published_at ? formatShortDate(a.published_at) : '—'}</Subtle>,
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
          {a.status === 'draft' ? (
            <Button size='sm' aria-label={`Publish ${a.title}`} onClick={() => p.onPublish(a)}>
              Publish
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
        description="What every user sees in What's new. A draft stays here until you publish it."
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
