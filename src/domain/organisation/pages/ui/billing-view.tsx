import {
  Box,
  DataTable,
  EmptyState,
  PageHeader,
  RowList,
  SectionTitle,
  StatusDot,
  Stats,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'

import { priceLabel } from '../../adapters/billing'
import type { Billing, BillingSummary, Invoice } from '../../types'
import { BankCard, EmptyBankCard } from './bank-card'

type BillingViewProps = {
  billing: Billing
  seatsUsed: number
  seatsMax: number
  summary: BillingSummary
  invoices: ReadonlyArray<Invoice>
  canManageBilling?: boolean
  onChangePlan: () => void
  onUpdateCard: () => void
  onDownload: (invoice: Invoice) => void
}

export function BillingView({
  billing,
  seatsUsed,
  seatsMax,
  summary,
  invoices,
  canManageBilling,
  onChangePlan,
  onUpdateCard,
  onDownload,
}: BillingViewProps) {
  return (
    <>
      <PageHeader title='Plan & invoices' />
      <div className='grid grid-cols-2 gap-6 max-[860px]:grid-cols-1'>
        <Box title='Plan'>
          <RowList
            rows={[
              { label: 'Plan', value: billing.plan },
              { label: 'Price', value: priceLabel(billing.plan) },
              { label: 'Seats', value: `${seatsUsed} of ${seatsMax} used` },
            ]}
          />
          <div className='px-4 pb-4'>
            <Button onClick={onChangePlan}>Change plan</Button>
          </div>
        </Box>
        <Box title='Payment method'>
          <div className='flex flex-col gap-4 p-4'>
            {billing.cardInfo ? (
              <BankCard card={billing.cardInfo} failing={billing.paymentMethod === 'failing'} />
            ) : (
              <EmptyBankCard />
            )}
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div className='min-w-0 text-[13.5px]'>
                <div className='text-muted-foreground'>Billing email</div>
                <div className='truncate'>{billing.email}</div>
              </div>
              <Button disabled={canManageBilling === false} onClick={onUpdateCard}>
                {billing.hasAccount ? 'Update card' : 'Add billing details'}
              </Button>
            </div>
          </div>
        </Box>
      </div>
      <SectionTitle title='This month so far' description={summary.title} />
      <Stats
        items={[
          { label: 'this month', value: summary.total, sub: 'estimate so far' },
          {
            label: 'deployments',
            value: String(summary.deployments),
            sub: 'billed this month',
          },
          { label: 'per month', value: summary.monthly, sub: 'at current deployments' },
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
