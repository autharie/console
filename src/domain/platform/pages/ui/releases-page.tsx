import { Box, DataTable, Icon, PageHeader, Pagination, Tag, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Schemas } from '@/api/api.client'
import {
  RISK_LABELS,
  RISK_TONES,
  STATUS_LABELS,
  STATUS_TONES,
  canOfferToEveryone,
  nextStatuses,
  stillServing,
} from '../../releases/status'
import type { Release } from '../../types'
import { EmptyRow, Mono, NameCell, Subtle } from './cells'

type Props = {
  rows: Release[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
  onOpen: (release: Release) => void
  onPublish: () => void
  onMove: (release: Release, status: Schemas.ReleaseStatus) => void
  onOffer: (release: Release) => void
}

export const StatusTag = ({ status }: { status: Schemas.ReleaseStatus }) => (
  <Tag tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Tag>
)

export const RiskTag = ({ risk }: { risk: Schemas.BreakingRisk }) => (
  <Tag tone={RISK_TONES[risk]}>{RISK_LABELS[risk]}</Tag>
)

type ActionsProps = {
  release: Release
  onMove: (status: Schemas.ReleaseStatus) => void
  onOffer: () => void
}

export function ReleaseActions({ release, onMove, onOffer }: ActionsProps) {
  const moves = nextStatuses(release.status)
  return (
    <span className='inline-flex items-center gap-1.5'>
      {canOfferToEveryone(release) ? (
        <Button size='sm' onClick={onOffer}>
          Offer to everyone
        </Button>
      ) : null}
      {moves.length ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size='sm' aria-label={`Move ${release.version}`}>
              Move
              <Icon name='chev' />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='min-w-40'>
            {moves.map((status) => (
              <DropdownMenuItem
                key={status}
                variant={status === 'withdrawn' ? 'destructive' : 'default'}
                onSelect={() => onMove(status)}
              >
                {STATUS_LABELS[status]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </span>
  )
}

export function ReleasesPage(p: Props) {
  const columns: Column<Release>[] = [
    {
      key: 'version',
      header: 'Version',
      cell: (r) => <NameCell name={r.version} mono />,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (r) => (
        <>
          <StatusTag status={r.status} />
          {stillServing(r.status, r.deployments) ? (
            <span className='block text-[12.5px]/[18px] text-wa'>still serving</span>
          ) : null}
        </>
      ),
    },
    { key: 'risk', header: 'Risk', cell: (r) => <RiskTag risk={r.risk} /> },
    {
      key: 'audience',
      header: 'Audience',
      hideOnMobile: true,
      cell: (r) => <Subtle>{r.audience}</Subtle>,
    },
    {
      key: 'from',
      header: 'Upgrades from',
      hideOnMobile: true,
      cell: (r) => <Mono muted>{r.upgradesFrom}</Mono>,
    },
    {
      key: 'deps',
      header: 'Deployments',
      align: 'right',
      cell: (r) => (r.deployments === 0 ? <Subtle>nothing runs it</Subtle> : r.deployments),
    },
    {
      key: 'act',
      header: '',
      align: 'right',
      cell: (r) => (
        <span
          role='presentation'
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <ReleaseActions
            release={r}
            onMove={(status) => p.onMove(r, status)}
            onOffer={() => p.onOffer(r)}
          />
        </span>
      ),
    },
  ]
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
