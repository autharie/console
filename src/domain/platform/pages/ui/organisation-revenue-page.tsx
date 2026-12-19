import { Box, DataTable, Tag, type Column } from '@/components/mockup'
import { cn } from '@/lib/utils'
import type {
  OrganisationRevenueView,
  RevenueTotal,
  StatementRow,
  SubscriptionRow,
} from '../../adapters/organisation-revenue'
import { EmptyRow, NameCell, Subtle } from './cells'

type Props = {
  view: OrganisationRevenueView
  onDeployment: (deploymentId: string) => void
}

const Figure = ({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: RevenueTotal['tone']
}) => (
  <div className='flex min-w-0 flex-col border-r border-border px-4 py-3 last:border-r-0'>
    <small className='block text-[13px] text-muted-foreground'>{label}</small>
    <b className={cn('mt-1 text-xl/7 font-medium tabular-nums', tone === 'er' && 'text-er')}>
      {value}
    </b>
  </div>
)

const statementColumns: Column<StatementRow>[] = [
  { key: 'period', header: 'Month', cell: (s) => <span className='font-medium'>{s.period}</span> },
  { key: 'amount', header: 'Amount', align: 'right', cell: (s) => s.amount },
  {
    key: 'status',
    header: 'Status',
    cell: (s) => <Tag tone={s.tone === 'neutral' ? undefined : s.tone}>{s.statusLabel}</Tag>,
  },
  {
    key: 'invoice',
    header: 'Invoice',
    align: 'right',
    cell: (s) =>
      s.invoiceUrl ? (
        <a
          href={s.invoiceUrl}
          target='_blank'
          rel='noopener noreferrer'
          className='text-brand hover:underline'
        >
          Invoice
        </a>
      ) : (
        <Subtle>—</Subtle>
      ),
  },
]

export function OrganisationRevenuePage({ view, onDeployment }: Props) {
  const subscriptionColumns: Column<SubscriptionRow>[] = [
    {
      key: 'deployment',
      header: 'Deployment',
      cell: (s) =>
        s.deploymentName !== null ? (
          <button
            type='button'
            onClick={() => onDeployment(s.deploymentId)}
            className='cursor-pointer border-0 bg-transparent p-0 text-left font-medium text-brand hover:underline'
          >
            {s.deploymentName}
          </button>
        ) : (
          <NameCell name='Deleted deployment' sub={s.deletedId} subMono />
        ),
    },
    { key: 'offer', header: 'Offer', cell: (s) => s.offer },
    { key: 'price', header: 'Monthly price', align: 'right', cell: (s) => s.price },
    { key: 'start', header: 'Start', hideOnMobile: true, cell: (s) => s.start },
    { key: 'end', header: 'End', hideOnMobile: true, cell: (s) => s.end },
    {
      key: 'reason',
      header: 'Ended',
      cell: (s) => (
        <span className='flex flex-wrap items-center gap-1.5'>
          {s.endReason ? s.endReason : <Subtle>—</Subtle>}
          {s.neverRan ? <Tag tone='wa'>Never ran</Tag> : null}
        </span>
      ),
    },
  ]
  return (
    <div className='flex flex-col gap-4'>
      <Box title='Recurring revenue'>
        <div className='grid grid-cols-3 max-sm:grid-cols-1'>
          <Figure label='MRR' value={view.mrr} />
          <Figure label='ARR' value={view.arr} />
          <div className='flex items-center px-4 py-3 text-[13.5px] text-muted-foreground'>
            {view.payingSince}
          </div>
        </div>
      </Box>
      <Box title='Totals'>
        <div className='grid grid-cols-3 max-sm:grid-cols-1'>
          {view.totals.map((t) => (
            <Figure key={t.label} label={t.label} value={t.value} tone={t.tone} />
          ))}
        </div>
      </Box>
      <Box title='Statements'>
        {view.statements.length ? (
          <DataTable columns={statementColumns} rows={view.statements} rowKey={(s) => s.period} />
        ) : (
          <EmptyRow>No statement yet.</EmptyRow>
        )}
      </Box>
      <Box title='Subscriptions'>
        {view.subscriptions.length ? (
          <DataTable
            columns={subscriptionColumns}
            rows={view.subscriptions}
            rowKey={(s) => s.key}
          />
        ) : (
          <EmptyRow>No paid subscription yet.</EmptyRow>
        )}
      </Box>
    </div>
  )
}
