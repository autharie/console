import { Box, DataTable, Icon, PageHeader, Pagination, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { DataPlane } from '@/domain/shared/types'
import { cn } from '@/lib/utils'
import { planeShapeText } from '../../adapters/shape'
import { EmptyRow, Muted, NameCell, Status } from './cells'

type Props = {
  rows: DataPlane[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
  onOpen: (plane: DataPlane) => void
  onBuild: () => void
  onRegister: () => void
}

export function CpuBar({ plane }: { plane: DataPlane }) {
  const [used, max] = plane.cpu
  if (!max) return <span className='text-subtle'>—</span>
  return (
    <div className='min-w-[120px]'>
      <div className='h-1 overflow-hidden rounded-xs bg-secondary'>
        <i
          className={cn('block h-full', used / max > 0.85 ? 'bg-er' : 'bg-brand')}
          style={{ width: `${Math.min(100, (used / max) * 100)}%` }}
        />
      </div>
      <span className='block text-[12.5px]/[18px] text-subtle'>
        {used} / {max} vCPU
      </span>
    </div>
  )
}

const columns: Column<DataPlane>[] = [
  {
    key: 'name',
    header: 'Name',
    cell: (d) => (
      <NameCell
        name={d.name}
        mono
        sub={[d.region, `operator ${d.version}`, planeShapeText(d)].filter(Boolean).join(' · ')}
      />
    ),
  },
  { key: 'provider', header: 'Provider', hideOnMobile: true, cell: (d) => d.provider },
  { key: 'status', header: 'Status', cell: (d) => <Status code={d.status} label={d.label} /> },
  { key: 'cpu', header: 'CPU reserved', cell: (d) => <CpuBar plane={d} /> },
  {
    key: 'memory',
    header: 'Memory',
    hideOnMobile: true,
    cell: (d) => (
      <Muted>
        {d.memory[0]} / {d.memory[1]} GiB
      </Muted>
    ),
  },
  { key: 'deployments', header: 'Deployments', align: 'right', cell: (d) => d.deployments },
  { key: 'owner', header: 'Owner', hideOnMobile: true, cell: (d) => <Muted>{d.owner}</Muted> },
]

export function DataPlanesPage(p: Props) {
  return (
    <>
      <PageHeader
        title='Data planes'
        description='Clusters that run deployments.'
        actions={
          <>
            <Button onClick={p.onBuild}>Build data plane</Button>
            <Button variant='pri' onClick={p.onRegister}>
              <Icon name='plus' />
              Register data plane
            </Button>
          </>
        }
      />
      <Box>
        {p.total ? (
          <DataTable
            columns={columns}
            rows={p.rows}
            rowKey={(d) => d.id}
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
          <EmptyRow>No data plane registered.</EmptyRow>
        )}
      </Box>
    </>
  )
}
