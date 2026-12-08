import type { ReactNode } from 'react'

import { Box, Chart, DataTable, Icon, PageHeader, RowList } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import type { Target } from '@/lib/nav'
import { cn } from '@/lib/utils'
import { short, type Pt } from '@/lib/seeded'

import { FAILED_SIGNINS, OVERVIEW_RANGES, SIGN_IN_METHODS } from '../../data/constants'
import type { MetricDef, MetricKey, OverviewRange } from '../../types'
import { Mono, Muted, Subtle } from './form'
import { OverviewTiles, type OverviewTilesProps } from './overview-tiles'
import { RangeSegments } from './range-segments'

const linkClass = 'text-[13px] text-muted-foreground hover:text-brand'

export type ActivityProps = {
  metric: MetricKey
  range: OverviewRange
  from?: string
  to?: string
  rangeLabel: string
  points: Pt[]
  unit: string
  lab: (t: Date) => string
  full: (t: Date) => string
  days: number
  values: Array<{ def: MetricDef; value: number; delta: number }>
  onMetric: (key: MetricKey) => void
  onRange: (range: Exclude<OverviewRange, 'custom'>) => void
  onCustomRange: (from: string, to: string) => void
}

function ActivityBox({
  metric,
  range,
  from,
  to,
  rangeLabel,
  points,
  unit,
  lab,
  full,
  values,
  onMetric,
  onRange,
  onCustomRange,
}: ActivityProps) {
  return (
    <Box
      title='Activity'
      actions={
        <RangeSegments
          ariaLabel='Date range'
          value={range}
          options={OVERVIEW_RANGES.map((r) => ({ value: r.key, label: r.label }))}
          onChange={onRange}
          custom={{
            active: range === 'custom',
            label: rangeLabel,
            from,
            to,
            historyDays: 90,
            onApply: onCustomRange,
          }}
        />
      }
    >
      <div
        role='tablist'
        className='grid grid-cols-6 border-b border-border max-lg:grid-cols-3 max-sm:grid-cols-2'
      >
        {values.map(({ def, value, delta }) => {
          const good = delta >= 0 === def.direction > 0
          const on = metric === def.key
          return (
            <button
              key={def.key}
              type='button'
              role='tab'
              aria-selected={on}
              onClick={() => onMetric(def.key)}
              className={cn(
                'cursor-pointer border-0 border-r border-border bg-transparent px-4 py-3.5 text-left shadow-[inset_0_2px_0_transparent] last:border-r-0 hover:bg-surface max-lg:border-b',
                on && 'bg-surface shadow-[inset_0_2px_0_var(--brand)]'
              )}
            >
              <small className='block text-[13px] text-muted-foreground'>{def.label}</small>
              <b className='block text-xl/[30px] font-medium tabular-nums'>{short(value)}</b>
              <em className={cn('text-[12.5px] not-italic', good ? 'text-ok' : 'text-er')}>
                {delta < 0 ? '↘' : '↗'} {Math.abs(delta)}%
              </em>{' '}
              <em className='text-[12.5px] text-subtle not-italic'>vs previous</em>
            </button>
          )
        })}
      </div>
      <Chart pts={points} unit={unit} lab={lab} full={full} className='mx-2 mt-3 mb-2' />
    </Box>
  )
}

export type OverviewPageProps = {
  realmName: string
  mau: number
  issuer: string
  tiles: Omit<OverviewTilesProps, 'realmName' | 'mau'>
  activity: ActivityProps
  loginTarget: Target
  logsTarget: Target
  brandingTarget: Target
  onNewRealm: () => void
  onNewApplication: () => void
  onNewUser: () => void
  onCopied: () => void
}

function EmptyRealm({
  onNewApplication,
  onNewUser,
}: Pick<OverviewPageProps, 'onNewApplication' | 'onNewUser'>) {
  return (
    <section className='rounded-lg border border-border bg-background'>
      <div className='px-5 py-12 text-center text-[13.5px] text-muted-foreground'>
        <b className='mb-1.5 block text-[15px] font-medium text-foreground'>This realm is empty</b>
        Create an application first, then users can sign in to it.
        <div className='mt-4 flex justify-center gap-2'>
          <Button variant='pri' onClick={onNewApplication}>
            <Icon name='plus' />
            New application
          </Button>
          <Button onClick={onNewUser}>Create user</Button>
        </div>
      </div>
    </section>
  )
}

export function OverviewPage(props: OverviewPageProps) {
  const { realmName, mau, issuer, tiles, activity, onCopied } = props
  const host = issuer.replace('https://', '')
  const copy = (value: string, label?: string): ReactNode => (
    <button
      type='button'
      onClick={() => {
        void navigator.clipboard?.writeText(value)
        onCopied()
      }}
      className='inline-flex max-w-full cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-left font-mono text-[12.5px] text-foreground hover:text-brand'
    >
      <span className='truncate'>{label ?? value}</span>
      <Icon name='copy' className='size-3.5 shrink-0' />
    </button>
  )
  return (
    <>
      <PageHeader
        title={`Realm ${realmName}`}
        description='Users, applications and login settings of this realm.'
        actions={
          <>
            <Button onClick={props.onNewRealm}>
              <Icon name='plus' />
              New realm
            </Button>
            <Button asChild>
              <NavLink dest={props.loginTarget}>Preview login page</NavLink>
            </Button>
          </>
        }
      />
      {mau ? (
        <>
          <OverviewTiles realmName={realmName} mau={mau} {...tiles} />
          <div className='mt-6 grid grid-cols-[minmax(0,1fr)_360px] gap-6 max-lg:grid-cols-1'>
            <div className='grid content-start gap-6'>
              <ActivityBox {...activity} />
              <Box
                title='Recent failed sign-ins'
                actions={
                  <NavLink dest={props.logsTarget} className={linkClass}>
                    Logs
                  </NavLink>
                }
              >
                <DataTable
                  rows={FAILED_SIGNINS}
                  rowKey={(r) => r.time}
                  columns={[
                    { key: 'time', header: 'Time', cell: (r) => <Mono>{r.time}</Mono> },
                    { key: 'user', header: 'User', cell: (r) => r.user },
                    { key: 'reason', header: 'Reason', cell: (r) => <Muted>{r.reason}</Muted> },
                    {
                      key: 'source',
                      header: 'Source',
                      hideOnMobile: true,
                      cell: (r) => (
                        <Subtle>
                          <Mono>{r.source}</Mono>
                        </Subtle>
                      ),
                    },
                  ]}
                />
              </Box>
            </div>
            <div className='grid content-start gap-6'>
              <Box title='Endpoints'>
                <RowList
                  rows={[
                    { label: 'Issuer', value: copy(issuer, host) },
                    {
                      label: 'Discovery',
                      value: copy(
                        `${issuer}/.well-known/openid-configuration`,
                        '…/.well-known/openid-configuration'
                      ),
                    },
                    {
                      label: 'JWKS',
                      value: copy(
                        `${issuer}/protocol/openid-connect/certs`,
                        '…/openid-connect/certs'
                      ),
                    },
                  ]}
                />
              </Box>
              <Box
                title='Sign-in methods'
                actions={
                  <NavLink dest={props.brandingTarget} className={linkClass}>
                    Configure
                  </NavLink>
                }
              >
                <div className='grid gap-4 p-4'>
                  {SIGN_IN_METHODS.map((m) => (
                    <div key={m.label}>
                      <div className='mb-1.5 flex justify-between gap-3 text-[13.5px]'>
                        <span>{m.label}</span>
                        <span className='text-muted-foreground tabular-nums'>{m.percent}%</span>
                      </div>
                      <div className='h-1 overflow-hidden rounded-xs bg-secondary'>
                        <i className='block h-full bg-brand' style={{ width: `${m.percent}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </Box>
            </div>
          </div>
        </>
      ) : (
        <EmptyRealm {...props} />
      )}
    </>
  )
}
