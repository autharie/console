import {
  Box,
  DataTable,
  Field,
  PageHeader,
  Pagination,
  SectionTitle,
  type Column,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { UpgradeRequest } from '../../types'
import { EmptyRow, Mono, Status, Subtle } from './cells'

type Props = {
  dataPlaneNames: string[]
  versions: ReadonlyArray<string>
  /** Why no version can be picked, shown under the form. */
  versionsNote?: string
  dataPlane: string
  onDataPlane: (name: string) => void
  version: string
  onVersion: (version: string) => void
  onStart: () => void
  rows: UpgradeRequest[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
}

const columns: Column<UpgradeRequest>[] = [
  { key: 'dp', header: 'Data plane', cell: (u) => <Mono>{u.dataPlane}</Mono> },
  { key: 'version', header: 'Target version', cell: (u) => <Mono>{u.version}</Mono> },
  {
    key: 'status',
    header: 'Request status',
    cell: (u) => <Status code={u.status} label={u.label} />,
  },
  {
    key: 'requested',
    header: 'Requested',
    hideOnMobile: true,
    cell: (u) => <Subtle>{u.requested}</Subtle>,
  },
]

export function UpgradesPage(p: Props) {
  return (
    <>
      <PageHeader
        title='Data plane upgrades'
        description='Upgrade the Autharie operator running on each data plane.'
      />
      <Box title='Start an upgrade'>
        <div className='flex flex-wrap items-end gap-3 p-4'>
          <div className='w-[220px]'>
            <Field label='Data plane'>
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
            </Field>
          </div>
          <div className='w-40'>
            <Field label='Target version'>
              <Select value={p.version} onValueChange={p.onVersion} disabled={!p.versions.length}>
                <SelectTrigger aria-label='Target version'>
                  <SelectValue placeholder='No version' />
                </SelectTrigger>
                <SelectContent>
                  {p.versions.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className='mb-4'>
            <Button variant='pri' className='h-9' onClick={p.onStart} disabled={!p.version}>
              Start upgrade…
            </Button>
          </div>
        </div>
        {p.versionsNote ? (
          <p className='px-4 pb-4 text-sm text-muted-foreground'>{p.versionsNote}</p>
        ) : null}
      </Box>
      <SectionTitle title='Requests' />
      <Box>
        {p.total ? (
          <DataTable
            columns={columns}
            rows={p.rows}
            rowKey={(u) => u.id}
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
          <EmptyRow>No upgrade requested yet.</EmptyRow>
        )}
      </Box>
    </>
  )
}
