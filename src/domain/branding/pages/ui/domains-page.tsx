import { useState } from 'react'

import {
  Box,
  CopyButton,
  DataTable,
  EmptyState,
  Icon,
  PageHeader,
  Pagination,
  SectionTitle,
  StatusDot,
  paginate,
  type Column,
} from '@/components/mockup'
import { Menu } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import {
  checkedLabel,
  statusLabel,
  type CustomDomain,
  type DnsRecord,
} from '../../adapters/custom-domain'

type DomainsPageProps = {
  domains: CustomDomain[]
  now: number
  checking: string | null
  onAdd: () => void
  onCheck: (domain: CustomDomain) => void
  onRemove: (domain: CustomDomain) => void
}

const PAGE_SIZE = 10

const recordColumns: Column<DnsRecord>[] = [
  { key: 'type', header: 'Type', cell: (r) => r.type },
  {
    key: 'name',
    header: 'Name',
    cell: (r) => <CopyButton value={r.name} />,
  },
  { key: 'value', header: 'Value', cell: (r) => <CopyButton value={r.value} /> },
]

export function DomainsPage({
  domains,
  now,
  checking,
  onAdd,
  onCheck,
  onRemove,
}: DomainsPageProps) {
  const [page, setPage] = useState(1)
  const shown = paginate(domains, page, PAGE_SIZE)
  const pending = domains.filter((d) => d.status === 'pending')
  const columns: Column<CustomDomain>[] = [
    { key: 'domain', header: 'Domain', cell: (d) => <span className='font-medium'>{d.name}</span> },
    {
      key: 'status',
      header: 'Status',
      cell: (d) => (
        <StatusDot tone={d.status === 'verified' ? 'ok' : 'wa'}>{statusLabel(d.status)}</StatusDot>
      ),
    },
    {
      key: 'checked',
      header: 'Last check',
      hideOnMobile: true,
      cell: (d) => (
        <span className='text-muted-foreground'>{checkedLabel(d.lastCheckedAt, now)}</span>
      ),
    },
    {
      key: 'error',
      header: 'Last error',
      hideOnMobile: true,
      cell: (d) =>
        d.lastError ? (
          <span className='text-er'>{d.lastError}</span>
        ) : (
          <span className='text-subtle'>—</span>
        ),
    },
    {
      key: 'actions',
      header: '',
      shrink: true,
      align: 'right',
      cell: (d) => (
        <Menu
          anchor={
            <Button variant='ghost' size='sm-icon' aria-label={`Actions for ${d.name}`}>
              <Icon name='more' />
            </Button>
          }
          items={[
            { label: 'Check now', onSelect: () => onCheck(d) },
            null,
            { label: 'Remove', danger: true, onSelect: () => onRemove(d) },
          ]}
        />
      ),
    },
  ]
  return (
    <>
      <PageHeader
        title='Custom domains'
        description='Register the domain you want to serve the login page from. A verified domain is not served yet: routing traffic to it comes later.'
        actions={
          <Button variant='pri' onClick={onAdd}>
            <Icon name='plus' />
            Add domain
          </Button>
        }
      />
      <Box>
        {domains.length ? (
          <>
            <DataTable columns={columns} rows={shown.rows} rowKey={(d) => d.id} />
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={shown.total}
              onPageChange={setPage}
            />
          </>
        ) : (
          <EmptyState>No custom domain yet.</EmptyState>
        )}
      </Box>
      {pending.map((domain) => (
        <section key={domain.id}>
          <SectionTitle
            title={`DNS records for ${domain.name}`}
            description='Add both records at your DNS provider, then check.'
            actions={
              <Button size='sm' disabled={checking === domain.id} onClick={() => onCheck(domain)}>
                Check now
              </Button>
            }
          />
          <Box>
            <DataTable columns={recordColumns} rows={domain.records} rowKey={(r) => r.type} />
          </Box>
        </section>
      ))}
    </>
  )
}
