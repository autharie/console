import {
  Box,
  DataTable,
  FilterBar,
  PageHeader,
  Pagination,
  SearchInput,
  type Column,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { PlatformDeployment } from '../../types'
import { EmptyRow, Mono, Muted, NameCell, Status, Subtle } from './cells'

export type DeploymentFilter = 'all' | 'er' | 'in'

type Props = {
  rows: PlatformDeployment[]
  total: number
  q: string
  onQ: (q: string) => void
  dataPlane: string
  dataPlaneNames: string[]
  onDataPlane: (name: string) => void
  filter: DeploymentFilter
  counts: { er: number; in: number }
  onFilter: (filter: DeploymentFilter) => void
  page: number
  pageSize: number
  onPage: (page: number) => void
  onOpen: (deployment: PlatformDeployment) => void
  onUptime: (deployment: PlatformDeployment) => void
}

const columnsFor = (onUptime: Props['onUptime']): Column<PlatformDeployment>[] => [
  { key: 'name', header: 'Deployment', cell: (d) => <NameCell name={d.name} /> },
  { key: 'org', header: 'Organisation', cell: (d) => d.organisation },
  {
    key: 'dp',
    header: 'Data plane',
    hideOnMobile: true,
    cell: (d) => <Mono muted>{d.dataPlane}</Mono>,
  },
  { key: 'offer', header: 'Offer', hideOnMobile: true, cell: (d) => <Muted>{d.offer}</Muted> },
  { key: 'status', header: 'Status', cell: (d) => <Status code={d.status} label={d.label} /> },
  {
    key: 'archive',
    header: 'Last archive',
    align: 'right',
    hideOnMobile: true,
    cell: (d) => <Subtle>{d.lastArchive}</Subtle>,
  },
  {
    key: 'uptime',
    header: '',
    shrink: true,
    cell: (d) => (
      <span onClick={(e) => e.stopPropagation()}>
        <Button variant='ghost' size='sm' onClick={() => onUptime(d)}>
          Uptime
        </Button>
      </span>
    ),
  },
]

export function DeploymentsPage(p: Props) {
  return (
    <>
      <PageHeader title='Deployments' description='Every deployment on this installation.' />
      <FilterBar>
        <SearchInput value={p.q} onChange={p.onQ} placeholder='Search deployment or organisation' />
        <div className='w-[180px]'>
          <Select value={p.dataPlane} onValueChange={p.onDataPlane}>
            <SelectTrigger aria-label='Data plane'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>All data planes</SelectItem>
              {p.dataPlaneNames.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Segmented
          value={p.filter}
          onValueChange={p.onFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'er', label: 'Failed', count: p.counts.er },
            { value: 'in', label: 'In progress', count: p.counts.in },
          ]}
        />
      </FilterBar>
      <Box>
        {p.total ? (
          <DataTable
            columns={columnsFor(p.onUptime)}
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
          <EmptyRow>No deployment matches these filters.</EmptyRow>
        )}
      </Box>
    </>
  )
}
