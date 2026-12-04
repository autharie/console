import type { ReactNode } from 'react'

import { Box, StatusDot } from '@/components/mockup'
import { Button } from '@/components/ui/button'

import type { ActionRow } from '../../adapters/action'

type ActionsBoxProps = {
  rows: ReadonlyArray<ActionRow>
  hasMore: boolean
  loadingMore: boolean
  status?: ReactNode
  onOpen: (row: ActionRow) => void
  onLoadMore: () => void
}

export function ActionsBox({
  rows,
  hasMore,
  loadingMore,
  status,
  onOpen,
  onLoadMore,
}: ActionsBoxProps) {
  return (
    <Box title='Recent actions'>
      {status ?? (
        <>
          <ul className='m-0 list-none p-0'>
            {rows.map((row) => (
              <li key={row.id} className='border-b border-border last:border-b-0'>
                <button
                  type='button'
                  onClick={() => onOpen(row)}
                  className='grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-0 bg-transparent px-4 py-2.5 text-left text-[13.5px] hover:bg-surface'
                >
                  <span className='truncate'>{row.kind}</span>
                  <StatusDot tone={row.status.tone}>{row.status.label}</StatusDot>
                  <span className='col-span-2 text-[12.5px] text-subtle'>{row.createdAt}</span>
                </button>
              </li>
            ))}
          </ul>
          {hasMore ? (
            <div className='border-t border-border p-3 text-center'>
              <Button size='sm' disabled={loadingMore} onClick={onLoadMore}>
                Load more
              </Button>
            </div>
          ) : null}
        </>
      )}
    </Box>
  )
}
