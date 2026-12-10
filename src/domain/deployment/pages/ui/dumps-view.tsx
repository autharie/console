import type { ReactNode } from 'react'

import { Box, Callout, DataTable, Pad, SectionTitle, type Column } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import type { DumpRow, DumpStatusLine } from '../../adapters/dumps'

const STATUS_ICON = { in: 'info', ok: 'okc', er: 'xc' } as const

type DumpsViewProps = {
  header: ReactNode
  rows: DumpRow[]
  status: DumpStatusLine | null
  blockedReason: string | null
  onRestore: (dump: DumpRow) => void
}

export function DumpsView(p: DumpsViewProps) {
  const columns: Column<DumpRow>[] = [
    { key: 'taken', header: 'Taken', cell: (d) => <span className='font-medium'>{d.taken}</span> },
    {
      key: 'size',
      header: 'Size',
      cell: (d) => <span className='text-muted-foreground'>{d.size}</span>,
    },
    {
      key: 'action',
      header: '',
      shrink: true,
      cell: (d) => (
        <Button
          size='sm'
          disabled={p.blockedReason !== null}
          title={p.blockedReason ?? undefined}
          onClick={() => p.onRestore(d)}
        >
          Restore…
        </Button>
      ),
    },
  ]
  return (
    <>
      {p.header}
      <SectionTitle
        title='Nightly dumps'
        description='A dump of the database is taken once a day. The seven newest are kept.'
      />
      {p.status ? (
        <Callout tone={p.status.tone} icon={STATUS_ICON[p.status.tone]} className='mb-5'>
          {p.status.text}
        </Callout>
      ) : null}
      <Box>
        {p.rows.length === 0 ? (
          <Pad className='text-[13px] text-subtle'>
            No dump yet. The first one is taken during the night.
          </Pad>
        ) : (
          <DataTable columns={columns} rows={p.rows} rowKey={(d) => d.name} />
        )}
      </Box>
    </>
  )
}
