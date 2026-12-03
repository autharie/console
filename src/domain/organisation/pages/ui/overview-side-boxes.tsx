import { Box, EmptyState, Icon, ListItem } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import { orgPath, type Target } from '@/lib/nav'
import { fmt } from '@/lib/seeded'
import { cn } from '@/lib/utils'
import type { Deployment } from '@/domain/shared/types'

import { forecastOf, isOverQuota } from '../../lib/org-math'
import { ListRow, ListRows, RowText } from './list-row'

export type OnboardingTargets = { email: Target | null; backups: Target | null }

type OnboardingBoxProps = {
  orgId: string
  seatsUsed: number
  maxUsers: number
  targets: OnboardingTargets
}

const DONE = ['Create a deployment', 'Connect your first application', 'Add a payment method']

function TodoLink({ target, children }: { target: Target | null; children: string }) {
  if (!target) {
    return (
      <Button size='sm' disabled>
        {children}
      </Button>
    )
  }
  return (
    <Button size='sm' asChild>
      <NavLink dest={target}>{children}</NavLink>
    </Button>
  )
}

export function OnboardingBox({ orgId, seatsUsed, maxUsers, targets }: OnboardingBoxProps) {
  const total = DONE.length + 3
  return (
    <Box
      title='Before going to production'
      actions={
        <span className='text-[13px] text-muted-foreground'>
          {DONE.length} of {total} done
        </span>
      }
    >
      <div className='px-4 pt-4 pb-1'>
        <div className='h-1 overflow-hidden rounded-xs bg-secondary'>
          <i
            className='block h-full bg-brand'
            style={{ width: `${(DONE.length / total) * 100}%` }}
          />
        </div>
      </div>
      <ListRows>
        <ListRow>
          <RowText
            name='Send emails from your own domain'
            sub='Reset and verification emails come from noreply@autharie.cloud'
          />
          <TodoLink target={targets.email}>Configure</TodoLink>
        </ListRow>
        <ListRow>
          <RowText name='Invite your team' sub={`${seatsUsed} of ${maxUsers} seats used`} />
          <Button size='sm' asChild>
            <NavLink dest={orgPath(orgId, 'settings/members')}>Invite</NavLink>
          </Button>
        </ListRow>
        <ListRow>
          <RowText
            name='Copy backups to your own bucket'
            sub='Snapshots are stored by Autharie only'
          />
          <TodoLink target={targets.backups}>Set up</TodoLink>
        </ListRow>
        {DONE.map((label) => (
          <ListRow key={label} className='text-subtle'>
            <span className='flex text-ok'>
              <Icon name='check' className='size-4' />
            </span>
            <span>{label}</span>
          </ListRow>
        ))}
      </ListRows>
    </Box>
  )
}

export function ForecastBox({ deployments }: { deployments: ReadonlyArray<Deployment> }) {
  const rows = deployments.filter((d) => d.status !== 'er' && d.maxMau)
  return (
    <Box
      title='Month-end forecast'
      actions={<span className='text-[13px] text-muted-foreground'>assumes +20% growth</span>}
    >
      <div className='grid gap-4 p-4'>
        {rows.map((d) => {
          const current = (d.mau / d.maxMau) * 100
          const extra = Math.min(100 - current, (forecastOf(d) / d.maxMau) * 100 - current)
          const over = isOverQuota(d)
          return (
            <div key={d.id}>
              <div className='mb-1.5 flex justify-between gap-3 text-[13.5px]'>
                <span>{d.name}</span>
                <span className='tabular-nums text-muted-foreground'>
                  {fmt(d.mau)} → ~{fmt(forecastOf(d))} / {fmt(d.maxMau)}
                </span>
              </div>
              <div className='relative h-2.5 rounded-[5px] bg-secondary'>
                <i
                  className={cn(
                    'absolute inset-y-0 left-0 block rounded-l-[5px]',
                    over ? 'bg-er' : 'bg-brand'
                  )}
                  style={{ width: `${Math.min(100, current).toFixed(1)}%` }}
                />
                <u
                  className={cn(
                    'absolute inset-y-0 block rounded-r-[5px] no-underline',
                    over ? 'bg-er/30' : 'bg-brand-container'
                  )}
                  style={{
                    left: `${Math.min(100, current).toFixed(1)}%`,
                    width: `${Math.max(0, extra).toFixed(1)}%`,
                  }}
                />
              </div>
              {over ? (
                <span className='mt-1 block text-[12.5px] text-er'>
                  Over quota by about {fmt(forecastOf(d) - d.maxMau)} users
                </span>
              ) : null}
            </div>
          )
        })}
      </div>
    </Box>
  )
}

export type ActivityItem = { id: string; name: string; detail: string; time: string }

export function ActivityBox({
  orgId,
  items,
}: {
  orgId: string
  items: ReadonlyArray<ActivityItem> | null
}) {
  return (
    <Box
      title='Recent activity'
      actions={
        <NavLink
          dest={orgPath(orgId, 'audit')}
          className='text-[13px] text-brand hover:text-brand-hover'
        >
          Audit logs
        </NavLink>
      }
    >
      {items?.length ? (
        <ul className='m-0 list-none p-0'>
          {items.map(({ id, ...a }) => (
            <ListItem key={id} {...a} />
          ))}
        </ul>
      ) : (
        <EmptyState>{items ? 'No activity yet.' : 'Loading activity…'}</EmptyState>
      )}
    </Box>
  )
}
