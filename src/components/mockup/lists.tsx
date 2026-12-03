import type { ReactNode } from 'react'
import { Icon, type IconName } from './icons'

export function RowList({ rows }: { rows: { label: ReactNode; value: ReactNode }[] }) {
  return (
    <div className='px-4'>
      {rows.map((r, i) => (
        <div
          key={i}
          className='grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3 border-b border-border py-[11px] text-[13.5px] last:border-b-0'
        >
          <span className='text-muted-foreground'>{r.label}</span>
          <span>{r.value}</span>
        </div>
      ))}
    </div>
  )
}

export type TimelineItem = { icon: IconName; name: ReactNode; sub?: ReactNode; time?: ReactNode }

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ul className='m-0 list-none py-2 pl-0'>
      {items.map((x, i) => (
        <li
          key={i}
          className="relative grid grid-cols-[32px_minmax(0,1fr)_auto] items-start gap-3 px-4 py-2 text-[13.5px] not-last:before:absolute not-last:before:top-11 not-last:before:-bottom-1 not-last:before:left-[31.5px] not-last:before:w-px not-last:before:bg-border not-last:before:content-['']"
        >
          <span className='grid size-8 place-items-center rounded-full border border-border bg-surface text-muted-foreground'>
            <Icon name={x.icon} className='size-[15px]' />
          </span>
          <span className='pt-[5px]'>
            <span className='block'>{x.name}</span>
            {x.sub ? (
              <span className='block text-12-5 leading-[18px] text-subtle'>{x.sub}</span>
            ) : null}
          </span>
          <span className='pt-1.5 text-12-5 leading-5 whitespace-nowrap text-subtle'>{x.time}</span>
        </li>
      ))}
    </ul>
  )
}

export function ListGroup({ children }: { children?: ReactNode }) {
  return <ul className='m-0 list-none p-0'>{children}</ul>
}

type ListItemProps = { name: ReactNode; detail?: ReactNode; time?: ReactNode }

export function ListItem({ name, detail, time }: ListItemProps) {
  return (
    <li className='flex items-center gap-3 border-b border-border px-4 py-3 text-[13.5px] last:border-b-0'>
      <span className='min-w-0 flex-1'>
        <span className='font-medium'>{name}</span>{' '}
        {detail ? <span className='text-muted-foreground'>{detail}</span> : null}
      </span>
      <span className='text-12-5 leading-5 whitespace-nowrap text-subtle'>{time}</span>
    </li>
  )
}
