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

export type Column<T> = {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  align?: 'right'
  hideOnMobile?: boolean
  shrink?: boolean
}

type DataTableProps<T> = {
  columns: Column<T>[]
  rows: T[]
  rowKey?: (row: T, index: number) => Key
  onRowClick?: (row: T) => void
  clickable?: boolean
  dense?: boolean
  expand?: (row: T) => ReactNode
  extraRows?: ReactNode
  footer?: ReactNode
  className?: string
}

const colClass = (c: { align?: 'right'; hideOnMobile?: boolean; shrink?: boolean }) =>
  cn(
    c.align === 'right' && 'text-right whitespace-nowrap tabular-nums',
    c.hideOnMobile && 'max-sm:hidden',
    c.shrink && 'w-[1%]'
  )

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  clickable,
  dense,
  expand,
  extraRows,
  footer,
  className,
}: DataTableProps<T>) {
  const hover = clickable || onRowClick
  return (
    <>
      <div className='overflow-x-auto'>
        <Table className={cn('w-full border-collapse text-sm', dense && 'text-[13px]', className)}>
          <TableHeader className='[&_tr]:border-0'>
            <TableRow className='border-0 hover:bg-transparent'>
              {columns.map((c) => (
                <TableHead
                  key={c.key}
                  className={cn(
                    'h-10 border-b border-border bg-surface px-4 text-left font-mono text-xs font-normal whitespace-nowrap text-muted-foreground',
                    colClass(c)
                  )}
                >
                  {c.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, i) => {
              const extra = expand?.(row)
              const key = rowKey ? rowKey(row, i) : i
              return (
                <FragmentRows key={key}>
                  <TableRow
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'border-0 hover:bg-transparent',
                      hover && 'hover:[&>td]:bg-surface',
                      onRowClick && 'cursor-pointer'
                    )}
                  >
                    {columns.map((c) => (
                      <TableCell
                        key={c.key}
                        className={cn(
                          'border-b border-border px-4 py-0 align-middle in-[tr:last-child]:border-b-0',
                          dense ? 'h-9' : 'h-[52px]',
                          colClass(c)
                        )}
                      >
                        {c.cell(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                  {extra ? (
                    <TableRow className='border-0 hover:bg-transparent'>
                      <TableCell
                        colSpan={columns.length}
                        className='border-b border-border px-4 py-0'
                      >
                        {extra}
                      </TableCell>
                    </TableRow>
                  ) : null}
                </FragmentRows>
              )
            })}
            {extraRows}
          </TableBody>
        </Table>
      </div>
      {footer}
    </>
  )
}

function FragmentRows({ children }: { children: ReactNode }) {
  return <>{children}</>
}
