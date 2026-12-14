import {
  Box,
  DataTable,
  EmptyState,
  FilterBar,
  Icon,
  PageHeader,
  Pagination,
  Tag,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { formatDay } from '@/domain/identity/adapters/application'
import { Muted, Sub } from '@/domain/identity/pages/ui/form'

import {
  EMAIL_TYPE_OPTIONS,
  emailTypeLabel,
  type EmailType,
  type TemplateSummary,
} from '../../adapters/template'

type Filter = EmailType | 'all'

type TemplatesPageProps = {
  rows: TemplateSummary[]
  total: number
  page: number
  pageSize: number
  type: EmailType | undefined
  onType: (type: EmailType | undefined) => void
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onOpen: (template: TemplateSummary) => void
  onEdit: (template: TemplateSummary) => void
  onNew: () => void
}

const FILTERS: ReadonlyArray<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  ...EMAIL_TYPE_OPTIONS.map(([value, label]) => ({ value, label })),
]

export function TemplatesPage({
  rows,
  total,
  page,
  pageSize,
  type,
  onType,
  onPage,
  onPageSize,
  onOpen,
  onEdit,
  onNew,
}: TemplatesPageProps) {
  return (
    <>
      <PageHeader
        title='Email templates'
        description='MJML templates of this realm, one per email it sends.'
        actions={
          <Button variant='pri' onClick={onNew}>
            <Icon name='plus' />
            New template
          </Button>
        }
      />
      <FilterBar<Filter>
        segmented={{
          value: type ?? 'all',
          onValueChange: (value) => onType(value === 'all' ? undefined : value),
          options: FILTERS,
        }}
      />
      <Box>
        {rows.length === 0 ? (
          <EmptyState>
            {type
              ? `No ${emailTypeLabel(type).toLowerCase()} template in this realm yet.`
              : 'No email template in this realm yet.'}
          </EmptyState>
        ) : (
          <DataTable
            rows={rows}
            rowKey={(t) => t.id}
            onRowClick={onOpen}
            columns={[
              {
                key: 'name',
                header: 'Template',
                cell: (t) => (
                  <>
                    <span className='font-medium'>{t.name}</span>
                    <div className='sm:hidden'>
                      <Sub>{emailTypeLabel(t.emailType)}</Sub>
                    </div>
                  </>
                ),
              },
              {
                key: 'type',
                header: 'Type',
                hideOnMobile: true,
                cell: (t) => <Tag tone='br'>{emailTypeLabel(t.emailType)}</Tag>,
              },
              {
                key: 'updated',
                header: 'Updated',
                cell: (t) => <Muted>{formatDay(t.updatedAt)}</Muted>,
              },
              {
                key: 'actions',
                header: <span className='sr-only'>Actions</span>,
                align: 'right',
                shrink: true,
                cell: (t) => (
                  <Button
                    size='sm'
                    aria-label={`Edit ${t.name}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onEdit(t)
                    }}
                  >
                    Edit
                  </Button>
                ),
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
        )}
      </Box>
    </>
  )
}
