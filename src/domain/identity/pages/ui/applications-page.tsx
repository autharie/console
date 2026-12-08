import { Box, DataTable, EmptyState, Icon, PageHeader, Pagination } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { Application } from '@/domain/shared/types'

import { Muted, Mono, Strong, Subtle } from './form'

type ApplicationsPageProps = {
  rows: Application[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onOpen: (application: Application) => void
  onNew: () => void
}

export function ApplicationsPage({
  rows,
  total,
  page,
  pageSize,
  onPage,
  onPageSize,
  onOpen,
  onNew,
}: ApplicationsPageProps) {
  return (
    <>
      <PageHeader
        title='Applications'
        description='Everything that signs users in or requests tokens on realm customers.'
        actions={
          <Button variant='pri' onClick={onNew}>
            <Icon name='plus' />
            New application
          </Button>
        }
      />
      <Box>
        {rows.length === 0 ? (
          <EmptyState>No application in this realm yet.</EmptyState>
        ) : (
          <DataTable
            rows={rows}
            rowKey={(a) => a.id}
            onRowClick={onOpen}
            columns={[
              { key: 'name', header: 'Application', cell: (a) => <Strong>{a.name}</Strong> },
              {
                key: 'type',
                header: 'Type',
                hideOnMobile: true,
                cell: (a) => <Muted>{a.type}</Muted>,
              },
              {
                key: 'client',
                header: 'Client ID',
                hideOnMobile: true,
                cell: (a) => <Mono muted>{a.clientId}</Mono>,
              },
              {
                key: 'usage',
                header: 'Last 24 h',
                align: 'right',
                cell: (a) => (
                  <>
                    {a.usage} <Subtle>{a.usageUnit}</Subtle>
                  </>
                ),
              },
              {
                key: 'last',
                header: 'Last used',
                align: 'right',
                hideOnMobile: true,
                cell: (a) => <Subtle>{a.lastUsed}</Subtle>,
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
