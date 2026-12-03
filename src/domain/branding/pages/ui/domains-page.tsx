import { useState } from 'react'

import {
  CopyButton,
  DataTable,
  EmptyState,
  Icon,
  PageHeader,
  SectionTitle,
  Box,
  StatusDot,
  Pagination,
  paginate,
  type Column,
} from '@/components/mockup'
import { Menu } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import type { CustomDomain, DnsRecord } from '../../types'

type DomainsPageProps = {
  domains: CustomDomain[]
  pending: CustomDomain | null
  records: DnsRecord[]
  onAdd: () => void
  onCheck: (domain: CustomDomain) => void
  onShowRecords: (domain: CustomDomain) => void
  onRenew: (domain: CustomDomain) => void
  onRemove: (domain: CustomDomain) => void
}

const PAGE_SIZE = 10

export function DomainsPage({
  domains,
  pending,
  records,
  onAdd,
  onCheck,
  onShowRecords,
  onRenew,
  onRemove,
}: DomainsPageProps) {
  const [domainPage, setDomainPage] = useState(1)
  const [recordPage, setRecordPage] = useState(1)
  const shownDomains = paginate(domains, domainPage, PAGE_SIZE)
  const shownRecords = paginate(records, recordPage, PAGE_SIZE)
  const columns: Column<CustomDomain>[] = [
    { key: 'domain', header: 'Domain', cell: (d) => <span className='font-medium'>{d.name}</span> },
    {
      key: 'status',
      header: 'Status',
      cell: (d) => <StatusDot tone={d.status === 'ok' ? 'ok' : 'wa'}>{d.statusLabel}</StatusDot>,
    },
    {
      key: 'certificate',
      header: 'Certificate',
      hideOnMobile: true,
      cell: (d) =>
        d.certificate ? (
          <span className='text-muted-foreground'>{d.certificate}</span>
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
            ...(d.status === 'wa'
              ? [
                  { label: 'Check DNS now', onSelect: () => onCheck(d) },
                  { label: 'Show DNS records', onSelect: () => onShowRecords(d) },
                ]
              : [{ label: 'Renew certificate', onSelect: () => onRenew(d) }]),
            null,
            { label: 'Remove', danger: true, onSelect: () => onRemove(d) },
          ]}
        />
      ),
    },
  ]
  const recordColumns: Column<DnsRecord>[] = [
    { key: 'type', header: 'Type', cell: (r) => r.type },
    {
      key: 'name',
      header: 'Name',
      cell: (r) => <span className='font-mono text-[12.5px]'>{r.name}</span>,
    },
    { key: 'value', header: 'Value', cell: (r) => <CopyButton value={r.value} /> },
  ]
  return (
    <>
      <PageHeader
        title='Custom domains'
        description='Serve the login page and tokens from your own domain.'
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
            <DataTable columns={columns} rows={shownDomains.rows} rowKey={(d) => d.id} />
            <Pagination
              page={domainPage}
              pageSize={PAGE_SIZE}
              total={shownDomains.total}
              onPageChange={setDomainPage}
            />
          </>
        ) : (
          <EmptyState>No custom domain. Users see auth.autharie.cloud.</EmptyState>
        )}
      </Box>
      {pending ? (
        <>
          <SectionTitle
            title={`DNS records for ${pending.name}`}
            description='Add these at your DNS provider. We check every minute.'
            actions={
              <Button size='sm' onClick={() => onCheck(pending)}>
                Check now
              </Button>
            }
          />
          <Box>
            <DataTable columns={recordColumns} rows={shownRecords.rows} rowKey={(r) => r.type} />
            <Pagination
              page={recordPage}
              pageSize={PAGE_SIZE}
              total={shownRecords.total}
              onPageChange={setRecordPage}
            />
          </Box>
        </>
      ) : null}
    </>
  )
}
