import {
  Box,
  DataTable,
  Icon,
  PageHeader,
  SectionTitle,
  Tag,
  type Column,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { profileLabel } from '@/domain/offers/adapters/form'
import { summarizeLimits } from '@/domain/offers/adapters/limits'
import { priceLine, unitLabel, vatLine } from '@/domain/offers/adapters/price'
import type { CatalogueOffer } from '@/domain/offers/types'
import { EmptyRow, NameCell } from './cells'

type Props = {
  editable: CatalogueOffer[]
  legacy: CatalogueOffer[]
  showLegacy: boolean
  onToggleLegacy: () => void
  onNew: () => void
  onEdit: (offer: CatalogueOffer) => void
  onDelete: (offer: CatalogueOffer) => void
}

const Status = ({ offer }: { offer: CatalogueOffer }) => (
  <span className='inline-flex flex-wrap items-center gap-1.5'>
    {offer.legacy ? <Tag>Legacy</Tag> : null}
    {offer.legacy ? null : !offer.valid ? (
      <Tag tone='wa'>No data plane</Tag>
    ) : offer.availability === 'available' ? (
      <Tag tone='ok'>Available</Tag>
    ) : (
      <Tag>Hidden</Tag>
    )}
  </span>
)

const baseColumns: Column<CatalogueOffer>[] = [
  {
    key: 'title',
    header: 'Title',
    cell: (o) => <NameCell name={o.name} sub={o.code} subMono />,
  },
  {
    key: 'profile',
    header: 'Profile',
    hideOnMobile: true,
    cell: (o) => profileLabel(o.profile),
  },
  {
    key: 'price',
    header: 'Price',
    cell: (o) => (
      <>
        {priceLine(o.priceIncludingTaxMinor)}
        {o.priceMinor > 0 ? (
          <div className='text-[12px] text-muted-foreground'>
            {vatLine(o.priceMinor, o.vatRateBp)}
          </div>
        ) : null}
      </>
    ),
  },
  { key: 'unit', header: 'Unit', hideOnMobile: true, cell: (o) => unitLabel(o.unit) },
  {
    key: 'limits',
    header: 'Limits',
    hideOnMobile: true,
    cell: (o) => summarizeLimits(o.limits),
  },
  { key: 'status', header: 'Status', cell: (o) => <Status offer={o} /> },
  { key: 'subscriptions', header: 'Subscriptions', align: 'right', cell: (o) => o.subscriptions },
]

export function OffersPage(p: Props) {
  const columns: Column<CatalogueOffer>[] = [
    ...baseColumns,
    {
      key: 'actions',
      header: '',
      cell: (o) => (
        <span className='inline-flex items-center gap-1.5'>
          <Button size='sm' aria-label={`Edit ${o.name}`} onClick={() => p.onEdit(o)}>
            Edit
          </Button>
          <Button
            size='sm'
            variant='ghost'
            className='text-er'
            aria-label={`Delete ${o.name}`}
            onClick={() => p.onDelete(o)}
          >
            Delete
          </Button>
        </span>
      ),
    },
  ]
  return (
    <>
      <PageHeader
        title='Offers'
        description='What organisations can pick when they create a deployment, with its price and limits.'
        actions={
          <Button variant='pri' onClick={p.onNew}>
            <Icon name='plus' />
            New offer
          </Button>
        }
      />
      <Box>
        {p.editable.length ? (
          <DataTable columns={columns} rows={p.editable} rowKey={(o) => o.code} />
        ) : (
          <EmptyRow>No offer yet. Create one so organisations can pick it.</EmptyRow>
        )}
      </Box>
      {p.legacy.length ? (
        <>
          <SectionTitle
            title='Legacy offers'
            description='Read only. Existing deployments keep running on them.'
          />
          {p.showLegacy ? (
            <Box>
              <DataTable columns={baseColumns} rows={p.legacy} rowKey={(o) => o.code} />
            </Box>
          ) : null}
          <Button variant='ghost' onClick={p.onToggleLegacy}>
            {p.showLegacy ? 'Hide legacy offers' : 'Show legacy offers'}
          </Button>
        </>
      ) : null}
    </>
  )
}
