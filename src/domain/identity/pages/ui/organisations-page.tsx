import { Box, DataTable, EmptyState, Icon, PageHeader, Pagination, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import { formatDay } from '../../adapters/application'
import type { OrganisationSummary } from '../../adapters/iam-result'
import { Mono, Muted, Strong, Subtle } from './form'

type OrganisationsPageProps = {
  rows: OrganisationSummary[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onOpen: (org: OrganisationSummary) => void
  onNew: () => void
}

export function OrganisationsPage({
  rows,
  total,
  page,
  pageSize,
  onPage,
  onPageSize,
  onOpen,
  onNew,
}: OrganisationsPageProps) {
  return (
    <>
      <PageHeader
        title='Organisations'
        description='Customer organisations of this realm.'
        actions={
          <Button variant='pri' onClick={onNew}>
            <Icon name='plus' />
            New organisation
          </Button>
        }
      />
      <Box>
        {rows.length === 0 ? (
          <EmptyState>No organisation in this realm yet.</EmptyState>
        ) : (
          <DataTable
            rows={rows}
            rowKey={(o) => o.id}
            onRowClick={onOpen}
            columns={[
              {
                key: 'name',
                header: 'Organisation',
                cell: (o) => (
                  <>
                    <Strong>{o.name}</Strong>
                    <div className='sm:hidden'>
                      <Mono muted>{o.alias}</Mono>
                    </div>
                  </>
                ),
              },
              {
                key: 'alias',
                header: 'Alias',
                hideOnMobile: true,
                cell: (o) => <Mono muted>{o.alias}</Mono>,
              },
              {
                key: 'domain',
                header: 'Domain',
                hideOnMobile: true,
                cell: (o) => <Muted>{o.domain || '—'}</Muted>,
              },
              {
                key: 'enabled',
                header: 'Status',
                cell: (o) => (o.enabled ? <Tag tone='ok'>Enabled</Tag> : <Tag>Disabled</Tag>),
              },
              {
                key: 'created',
                header: 'Created',
                hideOnMobile: true,
                cell: (o) => <Subtle>{formatDay(o.createdAt)}</Subtle>,
              },
            ]}
            footer={
              <Pagination
                page={page}
                pageSize={pageSize}
                total={total}
                onPageChange={onPage}
                onPageSizeChange={total > 10 ? onPageSize : undefined}
              />
            }
          />
        )}
      </Box>
    </>
  )
}
