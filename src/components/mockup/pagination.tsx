import { Button } from '@/components/ui/button'
import { Icon } from './icons'

export function paginate<T>(items: readonly T[], page: number, pageSize: number) {
  const total = items.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const cur = Math.min(Math.max(1, page), pageCount)
  return { rows: items.slice((cur - 1) * pageSize, cur * pageSize), total, pageCount }
}

type PaginationProps = {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (size: number) => void
  pageSizes?: number[]
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizes = [10, 25, 50],
}: PaginationProps) {
  if (total <= pageSize && !onPageSizeChange) return null
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const cur = Math.min(Math.max(1, page), pageCount)
  const from = total ? (cur - 1) * pageSize + 1 : 0
  const to = Math.min(total, cur * pageSize)
  return (
    <div className='flex items-center gap-2 border-t border-border px-4 py-2 text-[13px] text-muted-foreground'>
      <span className='tabular-nums'>
        {from}-{to} of {total}
      </span>
      <span className='flex-1' />
      {onPageSizeChange ? (
        <select
          aria-label='Rows per page'
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className='h-7 rounded-md border border-border bg-background px-2 text-[13px] text-foreground outline-none hover:border-border-strong focus-visible:border-brand'
        >
          {pageSizes.map((n) => (
            <option key={n} value={n}>
              {n} / page
            </option>
          ))}
        </select>
      ) : null}
      <Button
        variant='ghost'
        size='sm-icon'
        aria-label='Previous page'
        disabled={cur <= 1}
        onClick={() => onPageChange(cur - 1)}
      >
        <Icon name='back' />
      </Button>
      <Button
        variant='ghost'
        size='sm-icon'
        aria-label='Next page'
        disabled={cur >= pageCount}
        onClick={() => onPageChange(cur + 1)}
      >
        <Icon name='back' className='rotate-180' />
      </Button>
    </div>
  )
}
