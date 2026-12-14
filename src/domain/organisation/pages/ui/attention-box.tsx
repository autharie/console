import type { ReactNode } from 'react'

import { Box, EmptyState, Icon, Tag, type IconName } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import { orgPath } from '@/lib/nav'
import { cn } from '@/lib/utils'

import type { AttentionItem } from '../../types'
import { ListRow, ListRows, RowText } from './list-row'

type AttentionBoxProps = {
  items: ReadonlyArray<AttentionItem>
  orgId: string
  onRetry: (deploymentId: string) => void
  onUpgrade: (deploymentId: string) => void
  onContactSupport: () => void
}

const ICON: Record<AttentionItem['action']['type'], IconName> = {
  retry: 'alert',
  plan: 'tri',
  upgrade: 'up',
  pilot: 'info',
  none: 'alert',
}

const TONE = { er: 'text-er', wa: 'text-wa', in: 'text-info' }

function Actions({
  item,
  orgId,
  onRetry,
  onUpgrade,
  onContactSupport,
}: Omit<AttentionBoxProps, 'items'> & { item: AttentionItem }): ReactNode {
  const { action } = item
  if (action.type === 'retry') {
    return (
      <>
        <Button size='sm' onClick={() => onRetry(action.deploymentId)}>
          Retry with "standard"
        </Button>
        <Button size='sm' variant='ghost' onClick={onContactSupport}>
          Contact support
        </Button>
      </>
    )
  }
  if (action.type === 'none') return null
  if (action.type === 'upgrade') {
    return (
      <Button size='sm' onClick={() => onUpgrade(action.deploymentId)}>
        Upgrade now
      </Button>
    )
  }
  return (
    <Button size='sm' asChild>
      <NavLink dest={orgPath(orgId, 'settings/billing')}>
        {action.type === 'plan' ? 'Change plan' : 'See the plan'}
      </NavLink>
    </Button>
  )
}

export function AttentionBox({ items, ...handlers }: AttentionBoxProps) {
  const tone = items.some((a) => a.kind === 'er')
    ? 'er'
    : items.some((a) => a.kind === 'wa')
      ? 'wa'
      : 'br'
  return (
    <Box
      title={
        <span className='inline-flex items-center gap-1.5'>
          Needs attention <Tag tone={tone}>{items.length}</Tag>
        </span>
      }
    >
      {items.length ? (
        <ListRows>
          {items.map((item) => (
            <ListRow key={item.key}>
              <span className={cn('flex flex-none', TONE[item.kind])}>
                <Icon name={ICON[item.action.type]} className='size-4' />
              </span>
              <RowText name={item.title} sub={item.detail} />
              <span className='flex flex-wrap justify-end gap-2'>
                <Actions item={item} {...handlers} />
              </span>
            </ListRow>
          ))}
        </ListRows>
      ) : (
        <EmptyState>
          <Icon name='okc' className='mr-1 inline size-4 text-ok' /> Everything is in order.
        </EmptyState>
      )}
    </Box>
  )
}
