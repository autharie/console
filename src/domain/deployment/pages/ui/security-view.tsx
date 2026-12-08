import type { ReactNode } from 'react'

import { Box, Callout, DataTable, Pagination, SectionTitle, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import type { Cidr } from '../../types'

type PageProps = {
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}

const pager = (p: PageProps) => (
  <Pagination
    page={p.page}
    pageSize={p.pageSize}
    total={p.total}
    onPageChange={p.onPage}
    onPageSizeChange={p.total > 10 ? p.onPageSize : undefined}
  />
)

type NetworkProps = PageProps & {
  deploymentName: string
  cidrs: Cidr[]
  range: string
  onRange: (value: string) => void
  onAdd: () => void
  onRemove: (id: string) => void
}

function NetworkAccess(p: NetworkProps) {
  const columns: Column<Cidr>[] = [
    {
      key: 'range',
      header: 'Range',
      cell: (c) => <span className='font-mono text-[12.5px]'>{c.range}</span>,
    },
    {
      key: 'action',
      header: '',
      shrink: true,
      cell: (c) => (
        <Button size='sm' variant='ghost' onClick={() => p.onRemove(c.id)}>
          Remove
        </Button>
      ),
    },
  ]
  return (
    <>
      <SectionTitle
        title='Network access'
        description={`Only these addresses can reach ${p.deploymentName}. Remove every range to allow any address.`}
      />
      <Box>
        {p.total ? (
          <DataTable columns={columns} rows={p.cidrs} rowKey={(c) => c.id} footer={pager(p)} />
        ) : (
          <Callout tone='wa' icon='tri' className='m-3'>
            Reachable from anywhere. Any address can reach this deployment.
          </Callout>
        )}
        <div className='flex flex-wrap gap-2 border-t border-border p-4'>
          <div className='w-[200px]'>
            <Input
              value={p.range}
              onChange={(e) => p.onRange(e.target.value)}
              placeholder='203.0.113.0/24'
              aria-label='Range'
            />
          </div>
          <Button variant='pri' onClick={p.onAdd}>
            Add range
          </Button>
        </div>
      </Box>
    </>
  )
}

type ApiClientProps = { issuing?: boolean; onIssue: () => void }

function ApiClient(p: ApiClientProps) {
  return (
    <>
      <SectionTitle
        title='API client'
        description='Issue a confidential client for the FerrisKey API. Issuing a new one replaces the previous. The secret is shown only once.'
      />
      <Box>
        <div className='flex flex-wrap items-center gap-2 p-4'>
          <Button variant='pri' onClick={p.onIssue} disabled={p.issuing}>
            Issue API client
          </Button>
        </div>
      </Box>
    </>
  )
}

export function SecurityView({
  header,
  network,
  apiClient,
}: {
  header: ReactNode
  network: NetworkProps
  apiClient: ApiClientProps
}) {
  return (
    <>
      {header}
      <NetworkAccess {...network} />
      <ApiClient {...apiClient} />
    </>
  )
}
