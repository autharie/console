import type { Key, ReactNode } from 'react'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

export type RowsColumn<T> = {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  align?: 'right'
  hideOnMobile?: boolean
}

type RowsTableProps<T> = {
  columns: RowsColumn<T>[]
  rows: T[]
  rowKey: (row: T) => Key
  onRowClick: (row: T) => void
  isSelected: (row: T) => boolean
  isFresh?: (row: T) => boolean
}

export function RowsTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  isSelected,
  isFresh,
}: RowsTableProps<T>) {
  return (
    <Table>
      <TableHeader className='[&_tr]:border-0'>
        <TableRow className='border-0 hover:bg-transparent'>
          {columns.map((c) => (
            <TableHead
              key={c.key}
              className={cn(c.align === 'right' && 'text-right', c.hideOnMobile && 'max-sm:hidden')}
            >
              {c.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const selected = isSelected(row)
          return (
            <TableRow
              key={rowKey(row)}
              tabIndex={0}
              clickable
              aria-selected={selected}
              onClick={() => onRowClick(row)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                onRowClick(row)
              }}
              className={cn(
                'border-0 outline-none last:[&>td]:border-b-0 focus-visible:[&>td]:bg-surface',
                selected && '[&>td]:bg-brand-soft hover:[&>td]:bg-brand-soft',
                isFresh?.(row) && 'nw'
              )}
            >
              {columns.map((c) => (
                <TableCell
                  key={c.key}
                  className={cn(
                    'h-[52px] border-b border-border',
                    c.align === 'right' && 'text-right whitespace-nowrap tabular-nums',
                    c.hideOnMobile && 'max-sm:hidden'
                  )}
                >
                  {c.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
