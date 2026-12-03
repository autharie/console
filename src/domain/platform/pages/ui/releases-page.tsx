import { Box, DataTable, Icon, PageHeader, Pagination, Tag, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { Release } from '@/domain/shared/types'
import { EmptyRow, Mono, NameCell, Subtle } from './cells'

type Props = {
  rows: Release[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
  onOpen: (release: Release) => void
  onPublish: () => void
}

export const RiskTag = ({ risk }: { risk: Release['risk'] }) =>
  risk === 'breaking' ? (
    <Tag tone='er'>Breaking</Tag>
  ) : risk === 'withdrawn' ? (
    <Tag tone='wa'>Withdrawn</Tag>
  ) : (
    <Tag>None</Tag>
  )

const columns: Column<Release>[] = [
  {
    key: 'version',
    header: 'Version',
    cell: (r) => <NameCell name={r.version} mono sub={r.notes} />,
  },
  { key: 'risk', header: 'Risk', cell: (r) => <RiskTag risk={r.risk} /> },
  {
    key: 'from',
    header: 'Upgrades from',
    hideOnMobile: true,
    cell: (r) => <Mono muted>{r.upgradesFrom}</Mono>,
  },
  {
    key: 'op',
    header: 'Min. operator',
    hideOnMobile: true,
    cell: (r) => <Mono muted>{r.minOperator}</Mono>,
  },
  {
    key: 'pub',
    header: 'Published',
    hideOnMobile: true,
    cell: (r) => <Subtle>{r.published}</Subtle>,
  },
  { key: 'deps', header: 'Deployments', align: 'right', cell: (r) => r.deployments },
]

export function ReleasesPage(p: Props) {
  return (
    <>
      <PageHeader
        title='Releases'
        description='Versions deployments can be created on or upgraded to.'
        actions={
          <Button variant='pri' onClick={p.onPublish}>
            <Icon name='plus' />
            Publish release
          </Button>
        }
      />
      <Box>
        {p.total ? (
          <DataTable
            columns={columns}
            rows={p.rows}
            rowKey={(r) => r.version}
            onRowClick={p.onOpen}
            footer={
              <Pagination
                page={p.page}
                pageSize={p.pageSize}
                total={p.total}
                onPageChange={p.onPage}
              />
            }
          />
        ) : (
          <EmptyRow>No release published.</EmptyRow>
        )}
      </Box>
    </>
  )
}
