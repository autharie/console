import { Box, DataTable, Icon, PageHeader, StatusDot, Tag, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { ProviderLogo } from '@/domain/organisation/pages/ui/provider-logo'
import { cn } from '@/lib/utils'
import {
  fullText,
  removeBlocker,
  usageShare,
  usageText,
  type Location,
} from '../../adapters/location'
import { EmptyRow, Mono } from './cells'

type Props = {
  rows: Location[]
  providerName: (provider: string) => string
  canOperate: boolean
  onNew: () => void
  onEdit: (location: Location) => void
  onDelete: (location: Location) => void
}

function Usage({ location }: { location: Location }) {
  const share = usageShare(location)
  return (
    <div className='min-w-[120px]'>
      {share === null ? null : (
        <div className='h-1 overflow-hidden rounded-xs bg-secondary'>
          <i
            className={cn(
              'block h-full',
              location.full ? 'bg-er' : share > 0.85 ? 'bg-wa' : 'bg-brand'
            )}
            style={{ width: `${share * 100}%` }}
          />
        </div>
      )}
      <span className='inline-flex flex-wrap items-center gap-1.5 text-[12.5px]/[18px] text-subtle'>
        {usageText(location)}
        {location.full ? <Tag tone='er'>{fullText(location)}</Tag> : null}
      </span>
    </div>
  )
}

export function LocationsPage(p: Props) {
  const columns: Column<Location>[] = [
    {
      key: 'provider',
      header: 'Provider',
      cell: (l) => (
        <span className='inline-flex items-center gap-2'>
          <ProviderLogo id={l.provider} className='size-4 shrink-0' />
          {p.providerName(l.provider)}
        </span>
      ),
    },
    { key: 'region', header: 'Region', cell: (l) => <Mono>{l.region}</Mono> },
    {
      key: 'status',
      header: 'Status',
      cell: (l) => (
        <StatusDot tone={l.open ? 'ok' : 'neutral'}>{l.open ? 'Open' : 'Closed'}</StatusDot>
      ),
    },
    { key: 'usage', header: 'Clusters in use', cell: (l) => <Usage location={l} /> },
  ]
  if (p.canOperate) {
    columns.push({
      key: 'actions',
      header: '',
      cell: (l) => {
        const blocker = removeBlocker(l)
        return (
          <span className='inline-flex items-center gap-1.5'>
            <Button size='sm' aria-label={`Edit ${l.key}`} onClick={() => p.onEdit(l)}>
              Edit
            </Button>
            <span title={blocker ?? undefined}>
              <Button
                size='sm'
                variant='ghost'
                className='text-er'
                aria-label={`Delete ${l.key}`}
                disabled={blocker !== null}
                onClick={() => p.onDelete(l)}
              >
                Delete
              </Button>
            </span>
          </span>
        )
      },
    })
  }
  return (
    <>
      <PageHeader
        title='Locations'
        description='Where the platform builds clusters, and how many each provider region may hold at once. A closed or full location is out of stock for new deployments; clusters already built keep running.'
        actions={
          p.canOperate ? (
            <Button variant='pri' onClick={p.onNew}>
              <Icon name='plus' />
              Add location
            </Button>
          ) : undefined
        }
      />
      <Box>
        {p.rows.length ? (
          <DataTable columns={columns} rows={p.rows} rowKey={(l) => l.key} />
        ) : (
          <EmptyRow>No location yet. The platform cannot build a cluster anywhere.</EmptyRow>
        )}
      </Box>
    </>
  )
}
