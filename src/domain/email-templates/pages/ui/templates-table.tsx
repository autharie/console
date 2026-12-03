import { DataTable, Pagination, type Column } from '@/components/mockup'
import { Box } from '@/components/mockup/box'
import { PageHeader } from '@/components/mockup/page-header'
import { Button } from '@/components/ui/button'

import type { EmailTemplate } from '../../types'

type TemplatesTableProps = {
  rows: EmailTemplate[]
  page: number
  pageSize: number
  total: number
  onEdit: (id: string) => void
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}

const columns = (): Column<EmailTemplate>[] => [
  { key: 'name', header: 'Template', cell: (t) => <span className='font-medium'>{t.name}</span> },
  {
    key: 'subject',
    header: 'Subject',
    cell: (t) => <span className='text-muted-foreground'>{t.subject}</span>,
  },
  {
    key: 'edited',
    header: 'Last edited',
    hideOnMobile: true,
    cell: (t) => <span className='text-subtle'>{t.edited}</span>,
  },
  {
    key: 'actions',
    header: '',
    shrink: true,
    cell: () => <Button size='sm'>Edit</Button>,
  },
]

export function TemplatesTable({
  rows,
  page,
  pageSize,
  total,
  onEdit,
  onPage,
  onPageSize,
}: TemplatesTableProps) {
  return (
    <>
      <PageHeader
        title='Email templates'
        description='Design each email with blocks. Variables are filled in when sent.'
      />
      <Box>
        <DataTable
          columns={columns()}
          rows={rows}
          rowKey={(t) => t.id}
          onRowClick={(t) => onEdit(t.id)}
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
      </Box>
    </>
  )
}
