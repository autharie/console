import { Callout, DataTable, Icon, StatusDot, Tag, type Column } from '@/components/mockup'
import { Menu, type MenuEntry } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { fmt } from '@/lib/seeded'
import { cn } from '@/lib/utils'
import type { Deployment } from '@/domain/shared/types'

import { isOutdated, quotaRatio } from '../../lib/org-math'

type DeploymentsTableProps = {
  deployments: ReadonlyArray<Deployment>
  compact?: boolean
  latestVersion: string | null
  onOpen: (deployment: Deployment) => void
  menuFor: (deployment: Deployment) => ReadonlyArray<MenuEntry>
  onRetry: (deployment: Deployment) => void
  onContactSupport: () => void
}

const quotaOf = (d: Deployment) =>
  d.failure || !d.maxMau ? '—' : `${Math.round(quotaRatio(d) * 100)}%`

function columnsFor({
  compact,
  menuFor,
  latestVersion,
}: Pick<DeploymentsTableProps, 'compact' | 'menuFor' | 'latestVersion'>) {
  const columns: Column<Deployment>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (d) => (
        <>
          <span className='block font-medium'>{d.name}</span>
          <span className='block text-[12.5px] text-subtle'>
            {d.plan} · {d.realms} realm{d.realms === 1 ? '' : 's'}
          </span>
        </>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (d) => <StatusDot tone={d.status}>{d.label}</StatusDot>,
    },
    {
      key: 'region',
      header: 'Region',
      hideOnMobile: true,
      cell: (d) => <span className='text-muted-foreground'>{d.region}</span>,
    },
    {
      key: 'version',
      header: 'Version',
      hideOnMobile: true,
      cell: (d) => (
        <>
          <span className='font-mono text-[12.5px]'>{d.version}</span>
          {isOutdated(d, latestVersion) && d.status === 'ok' ? (
            <>
              {' '}
              <Tag tone='br'>{latestVersion} available</Tag>
            </>
          ) : null}
        </>
      ),
    },
  ]
  if (!compact) {
    columns.push(
      {
        key: 'mau',
        header: 'MAU',
        align: 'right',
        hideOnMobile: true,
        cell: (d) => (d.mau ? fmt(d.mau) : '—'),
      },
      {
        key: 'updated',
        header: 'Last change',
        hideOnMobile: true,
        cell: (d) => (
          <>
            <span className='block text-muted-foreground'>{d.updated}</span>
            <span className='block text-[12.5px] text-subtle'>{d.updatedBy}</span>
          </>
        ),
      }
    )
  }
  columns.push({
    key: 'quota',
    header: 'Quota',
    align: 'right',
    cell: (d) => <span className={cn(quotaRatio(d) > 0.8 && 'text-wa')}>{quotaOf(d)}</span>,
  })
  if (!compact) {
    columns.push({
      key: 'actions',
      header: '',
      shrink: true,
      cell: (d) => (
        <span onClick={(e) => e.stopPropagation()}>
          <Menu
            items={menuFor(d)}
            anchor={
              <Button variant='ghost' size='sm-icon' aria-label='Actions'>
                <Icon name='more' />
              </Button>
            }
          />
        </span>
      ),
    })
  }
  return columns
}

export function DeploymentsTable(props: DeploymentsTableProps) {
  const { deployments, compact, onOpen, onRetry, onContactSupport } = props
  return (
    <DataTable
      columns={columnsFor(props)}
      rows={[...deployments]}
      rowKey={(d) => d.id}
      onRowClick={onOpen}
      expand={
        compact
          ? undefined
          : (d) =>
              d.failure ? (
                <Callout
                  tone='er'
                  icon='alert'
                  className='my-1 mb-2'
                  actions={
                    <>
                      <Button size='sm' onClick={() => onRetry(d)}>
                        Retry with "standard"
                      </Button>
                      <Button size='sm' variant='ghost' onClick={onContactSupport}>
                        Contact support
                      </Button>
                    </>
                  }
                >
                  {d.failure}
                </Callout>
              ) : null
      }
    />
  )
}
