import type { ReactNode } from 'react'

import {
  Box,
  Callout,
  DataTable,
  Pagination,
  SectionTitle,
  Tag,
  type Column,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { MY_ADDRESS } from '../../data/settings'
import type { Cidr, Grant } from '../../types'
import { plainOptions } from './select-options'
import { SimpleSelect } from './simple-select'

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
  label: string
  onRange: (value: string) => void
  onLabel: (value: string) => void
  onAdd: () => void
  onAddMine: () => void
  onRemove: (id: string) => void
}

function NetworkAccess(p: NetworkProps) {
  const columns: Column<Cidr>[] = [
    {
      key: 'range',
      header: 'Range',
      cell: (c) => <span className='font-mono text-[12.5px]'>{c.range}</span>,
    },
    { key: 'label', header: 'Label', cell: (c) => c.label },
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
          <div className='w-[170px]'>
            <Input
              value={p.label}
              onChange={(e) => p.onLabel(e.target.value)}
              placeholder='Label'
              aria-label='Label'
            />
          </div>
          <Button variant='pri' onClick={p.onAdd}>
            Add range
          </Button>
          <Button variant='ghost' onClick={p.onAddMine}>
            Add my address ({MY_ADDRESS})
          </Button>
        </div>
      </Box>
    </>
  )
}

type GrantsProps = PageProps & {
  grants: Grant[]
  durations: string[]
  duration: string
  onDuration: (value: string) => void
  issuing?: boolean
  onIssue: () => void
  onRevoke: (id: string) => void
}

function AdminAccess(p: GrantsProps) {
  const columns: Column<Grant>[] = [
    { key: 'name', header: 'Granted to', cell: (g) => g.name },
    {
      key: 'issued',
      header: 'Issued',
      hideOnMobile: true,
      cell: (g) => <span className='text-muted-foreground'>{g.issued}</span>,
    },
    {
      key: 'expires',
      header: 'Expires',
      cell: (g): ReactNode =>
        g.state === 'revoked' ? (
          <span className='text-subtle'>Revoked</span>
        ) : g.state === 'active' ? (
          <Tag tone='wa'>{g.expires}</Tag>
        ) : (
          <span className='text-subtle'>Expired</span>
        ),
    },
    {
      key: 'action',
      header: '',
      shrink: true,
      cell: (g) =>
        g.state === 'active' ? (
          <Button size='sm' variant='ghost' onClick={() => p.onRevoke(g.id)}>
            Revoke
          </Button>
        ) : null,
    },
  ]
  return (
    <>
      <SectionTitle
        title='Admin access'
        description='Open the FerrisKey admin console with a service account that expires on its own. Every grant is logged.'
      />
      <Box>
        <div className='flex flex-wrap items-center gap-2 p-4'>
          <div className='w-[180px]'>
            <SimpleSelect
              label='Duration'
              value={p.duration}
              onChange={p.onDuration}
              options={plainOptions(p.durations)}
            />
          </div>
          <Button variant='pri' onClick={p.onIssue} disabled={p.issuing}>
            Issue admin access
          </Button>
        </div>
        <DataTable columns={columns} rows={p.grants} rowKey={(g) => g.id} footer={pager(p)} />
      </Box>
    </>
  )
}

export function SecurityView({
  header,
  network,
  grants,
}: {
  header: ReactNode
  network: NetworkProps
  grants: GrantsProps
}) {
  return (
    <>
      {header}
      <NetworkAccess {...network} />
      <AdminAccess {...grants} />
    </>
  )
}
