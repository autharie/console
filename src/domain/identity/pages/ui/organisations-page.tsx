import { Box, DataTable, EmptyState, Icon, PageHeader, Pagination, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { fmt } from '@/lib/seeded'

import type { IdentityOrg, SsoState } from '../../types'
import { Muted, Strong, Subtle } from './form'

export function SsoTag({ sso }: { sso: SsoState }) {
  if (sso === 'pending') return <Tag tone='wa'>Setup pending</Tag>
  if (sso) return <Tag tone='br'>{sso}</Tag>
  return <Subtle>—</Subtle>
}

type OrganisationsPageProps = {
  rows: IdentityOrg[]
  total: number
  page: number
  pageSize: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onOpen: (org: IdentityOrg) => void
  onNew: () => void
}

export function OrganisationsPage({
  rows,
  total,
  page,
  pageSize,
  onPage,
  onPageSize,
  onOpen,
  onNew,
}: OrganisationsPageProps) {
  return (
    <>
      <PageHeader
        title='Organisations'
        description='Customer organisations inside this realm, each with its own members and optional single sign-on.'
        actions={
          <Button variant='pri' onClick={onNew}>
            <Icon name='plus' />
            New organisation
          </Button>
        }
      />
      <Box>
        {total ? (
          <DataTable
            rows={rows}
            rowKey={(o) => o.id}
            onRowClick={onOpen}
            columns={[
              { key: 'name', header: 'Organisation', cell: (o) => <Strong>{o.name}</Strong> },
              {
                key: 'domain',
                header: 'Domain',
                hideOnMobile: true,
                cell: (o) => <Muted>{o.domain}</Muted>,
              },
              { key: 'members', header: 'Members', align: 'right', cell: (o) => fmt(o.members) },
              { key: 'sso', header: 'Single sign-on', cell: (o) => <SsoTag sso={o.sso} /> },
              {
                key: 'created',
                header: 'Created',
                hideOnMobile: true,
                cell: (o) => <Subtle>{o.created}</Subtle>,
              },
            ]}
            footer={
              <Pagination
                page={page}
                pageSize={pageSize}
                total={total}
                onPageChange={onPage}
                onPageSizeChange={total > 10 ? onPageSize : undefined}
              />
            }
          />
        ) : (
          <EmptyState>No organisation yet.</EmptyState>
        )}
      </Box>
    </>
  )
}
