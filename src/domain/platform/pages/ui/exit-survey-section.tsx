import { Box, DataTable, EmptyState, type Column } from '@/components/mockup'
import type { ExitAnswerRow, ExitView } from '../../adapters/exit-survey'

const COLUMNS: Column<ExitAnswerRow>[] = [
  { key: 'date', header: 'Date', cell: (r) => <span className='whitespace-nowrap'>{r.date}</span> },
  { key: 'reason', header: 'Reason', cell: (r) => r.reason },
  { key: 'score', header: 'Score', cell: (r) => r.score, hideOnMobile: true },
  {
    key: 'comment',
    header: 'Comment',
    cell: (r) => <span className='block max-w-[420px] py-2 whitespace-normal'>{r.comment}</span>,
  },
]

function Figure({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <small className='block text-13 text-muted-foreground'>{label}</small>
      <b className='mt-1 block text-xl/7 font-medium tabular-nums'>{value}</b>
    </div>
  )
}

export function ExitSurveySection({ view }: { view: ExitView }) {
  return (
    <div className='mt-6'>
      <Box
        title='Why deployments are deleted'
        actions={<span className='text-[12.5px] text-subtle'>answers to the exit form</span>}
      >
        {view.total === 0 ? (
          <EmptyState>No exit survey answers yet.</EmptyState>
        ) : (
          <>
            <div className='flex flex-wrap gap-8 border-b border-border p-4'>
              <Figure label='Answers' value={view.total} />
              <Figure label='Average score' value={view.average} />
            </div>
            <ul className='m-0 flex list-none flex-col gap-3.5 p-4'>
              {view.reasons.map((r) => (
                <li
                  key={r.reason}
                  className='grid grid-cols-[200px_1fr_90px] items-center gap-3 text-[13px] max-sm:grid-cols-[1fr_90px]'
                >
                  <span>{r.reason}</span>
                  <div
                    aria-hidden='true'
                    className='h-1 overflow-hidden rounded-xs bg-secondary max-sm:hidden'
                  >
                    <i
                      className='block h-full rounded-[3px] bg-brand'
                      style={{ width: `${r.width}%` }}
                    />
                  </div>
                  <b className='text-right font-medium tabular-nums'>
                    {r.count} <span className='font-normal text-subtle'>{r.share}%</span>
                  </b>
                </li>
              ))}
            </ul>
            <DataTable columns={COLUMNS} rows={view.recent} rowKey={(r) => r.id} dense />
          </>
        )}
      </Box>
    </div>
  )
}
