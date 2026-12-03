import {
  Box,
  DataTable,
  PageHeader,
  RowList,
  SectionTitle,
  StatusDot,
  Stats,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'

import type { Billing, Invoice } from '../../types'

type BillingViewProps = {
  billing: Billing
  seatsUsed: number
  invoices: ReadonlyArray<Invoice>
  onChangePlan: () => void
  onUpdateCard: () => void
  onDownload: (invoice: Invoice) => void
}

export function BillingView({
  billing,
  seatsUsed,
  invoices,
  onChangePlan,
  onUpdateCard,
  onDownload,
}: BillingViewProps) {
  const starter = billing.plan === 'Starter'
  return (
    <>
      <PageHeader title='Plan & invoices' />
      <div className='grid grid-cols-2 gap-6 max-[860px]:grid-cols-1'>
        <Box title='Plan'>
          <RowList
            rows={[
              { label: 'Plan', value: billing.plan },
              {
                label: 'Price',
                value: starter
                  ? '€49 per deployment per month from Jan 1'
                  : 'Free until Jan 31, 2027, then €390 per deployment per month',
              },
              { label: 'Seats', value: `${seatsUsed} of 5 used` },
            ]}
          />
          <div className='px-4 pb-4'>
            <Button onClick={onChangePlan}>Change plan</Button>
          </div>
        </Box>
        <Box title='Payment method'>
          <RowList
            rows={[
              { label: 'Card', value: billing.card },
              { label: 'Expires', value: billing.cardExpiry },
              { label: 'Billing email', value: 'compta@acme-sante.fr' },
            ]}
          />
          <div className='px-4 pb-4'>
            <Button onClick={onUpdateCard}>Update card</Button>
          </div>
        </Box>
      </div>
      <SectionTitle title='This month so far' description='December, closes Dec 31' />
      <Stats
        items={[
          { label: 'deployments', value: '€0', sub: 'pilot' },
          { label: 'extra MAU', value: '€0', sub: 'none above quota' },
          { label: 'support', value: '€0', sub: 'included' },
          { label: 'after the pilot', value: '€439', sub: 'per month at current usage' },
        ]}
      />
      <SectionTitle title='Invoices' />
      <Box>
        <DataTable
          rows={[...invoices]}
          rowKey={(i) => i.number}
          columns={[
            { key: 'period', header: 'Period', cell: (i) => i.period },
            {
              key: 'number',
              header: 'Number',
              cell: (i) => <span className='font-mono text-[12.5px]'>{i.number}</span>,
            },
            { key: 'amount', header: 'Amount', align: 'right', cell: (i) => i.amount },
            { key: 'status', header: 'Status', cell: () => <StatusDot tone='ok'>Paid</StatusDot> },
            {
              key: 'pdf',
              header: '',
              shrink: true,
              cell: (i) => (
                <Button size='sm' variant='ghost' onClick={() => onDownload(i)}>
                  PDF
                </Button>
              ),
            },
          ]}
        />
      </Box>
    </>
  )
}
