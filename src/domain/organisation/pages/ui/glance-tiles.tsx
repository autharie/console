import type { ReactNode } from 'react'

import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import { orgPath } from '@/lib/nav'
import { fmt } from '@/lib/seeded'
import { cn } from '@/lib/utils'
import type { Deployment, Member } from '@/domain/shared/types'

import { uptimeLabel } from '../../adapters/usage'
import { SEATS_PER_ROW, forecastOf, initialsOf, isOverQuota, seatLayout } from '../../lib/org-math'
import type { AvailabilitySummary, BillingSummary } from '../../types'

const TONE_BG = {
  ok: 'bg-ok',
  er: 'bg-er',
  wa: 'bg-wa',
  in: 'bg-brand',
  neutral: 'bg-secondary',
}

function GlanceTile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='flex min-h-[196px] min-w-0 flex-col border-r border-border p-4 pb-3 last:border-r-0 max-lg:nth-2:border-r-0 max-lg:nth-[-n+2]:border-b'>
      <small className='block text-[13px] text-muted-foreground'>{label}</small>
      {children}
    </div>
  )
}

const Row = ({ children }: { children: ReactNode }) => (
  <div className='mt-1 flex items-center gap-2.5'>{children}</div>
)

const Big = ({ children }: { children: ReactNode }) => (
  <b className='block text-xl/7 font-medium tabular-nums'>{children}</b>
)

const Chip = ({ children }: { children: ReactNode }) => (
  <span className='rounded-sm bg-wa-soft px-1.5 text-[12.5px] leading-5 text-wa'>{children}</span>
)

const Sub = ({ children }: { children: ReactNode }) => (
  <span className='text-[12.5px] text-subtle'>{children}</span>
)

function AvailabilityTile({
  deployments,
  availability,
}: {
  deployments: ReadonlyArray<Deployment>
  availability: AvailabilitySummary | null
}) {
  const counts = new Map<string, number>()
  deployments.forEach((d) => counts.set(d.label, (counts.get(d.label) ?? 0) + 1))
  const summary = [...counts].map(([label, n]) => `${n} ${label.toLowerCase()}`).join(' · ')
  return (
    <GlanceTile label='Availability, 30 days'>
      <Row>
        <Big>{availability ? uptimeLabel(availability.uptime) : '—'}</Big>
      </Row>
      <Sub>{summary || 'no deployment'}</Sub>
      <div className='mt-auto flex h-[30px] gap-[3px]'>
        {(availability?.days ?? []).map((u) => (
          <span
            key={u.date}
            title={`${u.date} · ${u.label}`}
            className={cn('flex-1 rounded-[2px] hover:opacity-65', TONE_BG[u.tone])}
          />
        ))}
      </div>
      <div className='mt-1.5 flex justify-between font-mono text-[11px] text-subtle'>
        <span>{availability?.caption ?? 'No data yet'}</span>
        <span>today</span>
      </div>
    </GlanceTile>
  )
}

function QuotaTile({ deployments }: { deployments: ReadonlyArray<Deployment> }) {
  const active = deployments.filter((d) => d.status !== 'er')
  const used = active.reduce((a, d) => a + d.mau, 0)
  const quota = active.reduce((a, d) => a + d.maxMau, 0)
  const forecast = active.reduce((a, d) => a + forecastOf(d), 0)
  const usedPct = quota ? (used / quota) * 100 : 0
  const forecastPct = quota ? Math.min(100 - usedPct, (forecast / quota) * 100 - usedPct) : 0
  return (
    <GlanceTile label='MAU against quota'>
      <Row>
        <Big>{Math.round(usedPct)}%</Big>
        <Chip>~{quota ? Math.round((forecast / quota) * 100) : 0}% by month end</Chip>
      </Row>
      <Sub>
        {fmt(used)} of {fmt(quota)} included
      </Sub>
      <div className='relative mt-3 mb-1 h-2.5 rounded-[5px] bg-secondary'>
        <i
          className='absolute inset-y-0 left-0 block rounded-l-[5px] bg-brand'
          style={{ width: `${usedPct.toFixed(1)}%` }}
        />
        <u
          className='absolute inset-y-0 block rounded-r-[5px] bg-brand-container no-underline'
          style={{ left: `${usedPct.toFixed(1)}%`, width: `${forecastPct.toFixed(1)}%` }}
        />
      </div>
      <div className='mt-1.5 flex gap-3 text-[12.5px] text-muted-foreground'>
        <span className='inline-flex items-center gap-1.5'>
          <i className='size-2 rounded-[2px] bg-brand' />
          today
        </span>
        <span className='inline-flex items-center gap-1.5'>
          <i className='size-2 rounded-[2px] bg-brand-container' />
          forecast
        </span>
      </div>
      {deployments.filter(isOverQuota).map((d) => (
        <span key={d.id} className='mt-auto text-[12.5px] text-wa'>
          {d.name} will exceed its quota
        </span>
      ))}
    </GlanceTile>
  )
}

function BillTile({ bill }: { bill: BillingSummary | null }) {
  return (
    <GlanceTile label='Bill'>
      <Row>
        <Big>{bill?.total ?? '—'}</Big>
      </Row>
      <Sub>{bill ? `${bill.title}, estimate so far` : 'no statement yet'}</Sub>
      {bill ? (
        <div className='mt-auto grid gap-0.5'>
          <b className='text-xs font-medium text-muted-foreground'>{bill.monthly} per month</b>
          <span className='text-[11px] text-subtle'>
            {bill.deployments} deployment{bill.deployments === 1 ? '' : 's'} billed
          </span>
        </div>
      ) : null}
    </GlanceTile>
  )
}

function SeatsTile({
  members,
  pending,
  orgId,
  maxUsers,
}: {
  members: ReadonlyArray<Member>
  pending: ReadonlyArray<string>
  orgId: string
  maxUsers: number
}) {
  const seats = seatLayout(members.length, pending.length, maxUsers)
  return (
    <GlanceTile label='Team seats'>
      <Row>
        <Big>
          {members.length} of {maxUsers}
        </Big>
      </Row>
      <Sub>{pending.length ? `${pending.length} invitation pending` : 'no pending invitation'}</Sub>
      <div
        className='mt-3 grid gap-1.5'
        style={{ gridTemplateColumns: `repeat(${SEATS_PER_ROW}, minmax(0, 1fr))` }}
      >
        {members.slice(0, seats.members).map((m) => (
          <i
            key={m.email}
            title={m.name}
            className='grid aspect-square place-items-center rounded-full bg-brand-soft text-[10px] font-medium text-brand not-italic'
          >
            {initialsOf(m.name)}
          </i>
        ))}
        {pending.slice(0, seats.pending).map((email) => (
          <i
            key={email}
            title={email}
            className='grid aspect-square place-items-center rounded-full border border-dashed border-border-strong text-[10px] text-subtle not-italic'
          >
            …
          </i>
        ))}
        {Array.from({ length: seats.free }, (_, i) => (
          <i key={i} className='aspect-square rounded-full border border-dashed border-border' />
        ))}
        {seats.hidden ? (
          <i
            title={`${seats.hidden} more seats`}
            className='grid aspect-square place-items-center rounded-full bg-secondary text-[10px] text-muted-foreground not-italic'
          >
            +{seats.hidden}
          </i>
        ) : null}
      </div>
      <div className='mt-auto'>
        <Button size='sm' asChild>
          <NavLink dest={orgPath(orgId, 'settings/members')}>Invite</NavLink>
        </Button>
      </div>
    </GlanceTile>
  )
}

type OrgGlanceProps = {
  deployments: ReadonlyArray<Deployment>
  members: ReadonlyArray<Member>
  pendingEmails: ReadonlyArray<string>
  orgId: string
  maxUsers: number
  availability: AvailabilitySummary | null
  bill: BillingSummary | null
}

export function OrgGlance({
  deployments,
  members,
  pendingEmails,
  orgId,
  maxUsers,
  availability,
  bill,
}: OrgGlanceProps) {
  return (
    <div className='grid grid-cols-4 overflow-hidden rounded-lg border border-border max-lg:grid-cols-2'>
      <AvailabilityTile deployments={deployments} availability={availability} />
      <QuotaTile deployments={deployments} />
      <BillTile bill={bill} />
      <SeatsTile members={members} pending={pendingEmails} orgId={orgId} maxUsers={maxUsers} />
    </div>
  )
}
