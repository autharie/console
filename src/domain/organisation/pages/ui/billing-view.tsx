import {
  Box,
  DataTable,
  EmptyState,
  PageHeader,
  SectionTitle,
  StatusDot,
  Stats,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'

import { cadenceLabel, cadenceMeaning } from '@/domain/shared/adapters/cadence'

import type { Billing, BillingSummary, DeploymentsBilling, Invoice } from '../../types'
import { BankCard, EmptyBankCard } from './bank-card'

type BillingViewProps = {
  billing: Billing
  deployments: DeploymentsBilling
  seatsUsed: number
  seatsMax: number
  summary: BillingSummary
  invoices: ReadonlyArray<Invoice>
  canManageBilling?: boolean
  onUpdateCard: () => void
  onDownload: (invoice: Invoice) => void
}

export function BillingView({
  billing,
  deployments,
  seatsUsed,
  seatsMax,
  summary,
  invoices,
  canManageBilling,
  onUpdateCard,
  onDownload,
}: BillingViewProps) {
  return (
    <>
      <PageHeader title='Plan & invoices' />
      <div className='grid grid-cols-2 gap-6 max-[860px]:grid-cols-1'>
        <Box title='Deployments'>
          {deployments.rows.length ? (
            <div className='px-4'>
              {deployments.rows.map((d) => (
                <div
                  key={d.id}
                  className='flex items-center justify-between gap-3 border-b border-border py-[11px] text-[13.5px]'
                >
                  <div className='min-w-0'>
                    <div className='truncate font-medium'>{d.name}</div>
                    <div className='text-muted-foreground'>
                      {d.offer} · since {d.since}
                    </div>
                  </div>
                  <div className='shrink-0'>{d.price}</div>
                </div>
              ))}
              <div className='flex items-center justify-between py-[11px] text-[13.5px] font-medium'>
                <span>Total per month</span>
                <span>{deployments.total}</span>
              </div>
            </div>
          ) : (
            <p className='m-0 p-4 text-[13.5px] text-muted-foreground'>
              No deployment is subscribed yet.
            </p>
          )}
          <div className='border-t border-border px-4 py-[11px] text-[13.5px] text-muted-foreground'>
            Seats: {seatsUsed} of {seatsMax} used
          </div>
        </Box>
        <Box
          title='Payment method'
          actions={
            <Button size='sm' disabled={canManageBilling === false} onClick={onUpdateCard}>
              {billing.hasAccount ? 'Update card' : 'Add billing details'}
            </Button>
          }
        >
          <div className='flex flex-col gap-4 p-4'>
            <div className='min-w-0 text-[13.5px]'>
              <div className='text-muted-foreground'>Billing email</div>
              <div className='truncate'>{billing.email}</div>
            </div>
            <div className='min-w-0 text-[13.5px]'>
              <div className='text-muted-foreground'>Billing cadence</div>
              <div>Billed {cadenceLabel(billing.cadence).toLowerCase()}</div>
              <div className='mt-1 text-[12.5px]/[18px] text-subtle'>
                {cadenceMeaning(billing.cadence)}
              </div>
            </div>
            {billing.cardInfo ? (
              <BankCard card={billing.cardInfo} failing={billing.paymentMethod === 'failing'} />
            ) : (
              <EmptyBankCard />
            )}
          </div>
        </Box>
      </div>
      <SectionTitle title='This month so far' description={summary.title} />
      <Stats
        items={[
          { label: 'this month', value: summary.total, sub: 'TTC estimate so far' },
          {
            label: 'deployments',
            value: String(summary.deployments),
            sub: 'billed this month',
          },
          { label: 'per month', value: deployments.monthly, sub: 'TTC at current deployments' },
        ]}
      />
      <SectionTitle title='Invoices' />
      <Box>
        {invoices.length ? (
          <DataTable
            rows={[...invoices]}
            rowKey={(i) => i.number}
            columns={[
              { key: 'period', header: 'Period', cell: (i) => i.period },
              {
                key: 'number',
                header: 'Reference',
                cell: (i) => <span className='font-mono text-[12.5px]'>{i.number}</span>,
              },
              { key: 'amount', header: 'Amount', align: 'right', cell: (i) => i.amount },
              {
                key: 'status',
                header: 'Status',
                cell: (i) => <StatusDot tone={i.status.tone}>{i.status.label}</StatusDot>,
              },
              {
                key: 'pdf',
                header: '',
                shrink: true,
                cell: (i) => (
                  <Button size='sm' variant='ghost' disabled={!i.url} onClick={() => onDownload(i)}>
                    PDF
                  </Button>
                ),
              },
            ]}
          />
        ) : (
          <EmptyState>No invoice yet. Closed months appear here.</EmptyState>
        )}
      </Box>
    </>
  )
}
