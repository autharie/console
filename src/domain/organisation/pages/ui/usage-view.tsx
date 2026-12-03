import { Box, Chart, DataTable, EmptyState, PageHeader, SectionTitle } from '@/components/mockup'
import { fD, fmt, type Pt } from '@/lib/seeded'
import type { Deployment } from '@/domain/shared/types'

export type UsageTotals = ReadonlyMap<string, { signIns: number; tokens: number }>

type UsageViewProps = {
  deployments: ReadonlyArray<Deployment>
  points: ReadonlyArray<Pt>
  totals: UsageTotals
}

export function UsageView({ deployments, points, totals }: UsageViewProps) {
  return (
    <>
      <PageHeader title='Usage' description='Billable activity across all deployments.' />
      <Box title='Monthly active users, 30 days'>
        {points.length ? (
          <Chart
            pts={[...points]}
            unit='active users'
            lab={fD}
            full={fD}
            className='mx-2 mt-3 mb-2'
          />
        ) : (
          <EmptyState>No usage recorded yet.</EmptyState>
        )}
      </Box>
      <SectionTitle title='By deployment' />
      <Box>
        {deployments.length ? (
          <DataTable
            rows={[...deployments]}
            rowKey={(d) => d.id}
            columns={[
              { key: 'name', header: 'Deployment', cell: (d) => d.name },
              {
                key: 'mau',
                header: 'MAU',
                align: 'right',
                cell: (d) => (d.mau ? fmt(d.mau) : '—'),
              },
              {
                key: 'signins',
                header: 'Sign-ins',
                align: 'right',
                hideOnMobile: true,
                cell: (d) => fmt(totals.get(d.id)?.signIns ?? 0),
              },
              {
                key: 'tokens',
                header: 'Tokens',
                align: 'right',
                hideOnMobile: true,
                cell: (d) => fmt(totals.get(d.id)?.tokens ?? 0),
              },
              { key: 'extra', header: 'Billable extra', align: 'right', cell: () => '€0' },
            ]}
          />
        ) : (
          <EmptyState>No deployment yet.</EmptyState>
        )}
      </Box>
    </>
  )
}
