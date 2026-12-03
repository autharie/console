import { Box, Chart, DataTable, PageHeader, SectionTitle } from '@/components/mockup'
import { fD, fmt, gen } from '@/lib/seeded'
import type { Deployment } from '@/domain/shared/types'

const MAU_POINTS = gen(30, 864e5, 13683 * 4, 9)

export function UsageView({ deployments }: { deployments: ReadonlyArray<Deployment> }) {
  return (
    <>
      <PageHeader title='Usage' description='Billable activity across all deployments.' />
      <Box title='Monthly active users, 30 days'>
        <Chart pts={MAU_POINTS} unit='active users' lab={fD} full={fD} className='mx-2 mt-3 mb-2' />
      </Box>
      <SectionTitle title='By deployment' />
      <Box>
        <DataTable
          rows={deployments.filter((d) => d.mau)}
          rowKey={(d) => d.id}
          columns={[
            { key: 'name', header: 'Deployment', cell: (d) => d.name },
            { key: 'mau', header: 'MAU', align: 'right', cell: (d) => fmt(d.mau) },
            {
              key: 'signins',
              header: 'Sign-ins',
              align: 'right',
              hideOnMobile: true,
              cell: (d) => fmt(Math.round(d.mau * 11.3)),
            },
            {
              key: 'tokens',
              header: 'Tokens',
              align: 'right',
              hideOnMobile: true,
              cell: (d) => fmt(Math.round(d.mau * 94)),
            },
            { key: 'extra', header: 'Billable extra', align: 'right', cell: () => '€0' },
          ]}
        />
      </Box>
    </>
  )
}
