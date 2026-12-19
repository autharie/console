import type { ReactNode } from 'react'

import {
  Box,
  Chart,
  Icon,
  ListGroup,
  ListItem,
  Meters,
  PageHeader,
  Stats,
  type MeterItem,
} from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { fD, type Pt } from '@/lib/seeded'
import { cn } from '@/lib/utils'
import type { FleetVersion, Signal, StaffAction } from '../../types'
import { EmptyRow } from './cells'
import { BarStrip, Sparkline } from './graphics'
import { MetricTabs, type MetricTab } from './metric-tabs'

type StatItem = { label: string; value: ReactNode; sub: string; tone?: 'wa' | 'er' }

type Props = {
  range: ReactNode
  stats: StatItem[]
  metricTabs: MetricTab[]
  metric: string
  onMetric: (key: string) => void
  unit: string
  pts: Pt[]
  lab: (t: Date) => string
  full: (t: Date) => string
  tiles: {
    actions: Pt[]
    actionTotal: number
    cpuShare: number | null
    provisioningMedian: string
    provisioning: Pt[]
  }
  signals: Signal[]
  onOpenDataPlane: (name: string) => void
  versions: FleetVersion[]
  fleetTotal: number
  capacity: MeterItem[]
  staffActions: StaffAction[]
  onNavigate: (tail: string) => void
}

function Tile({
  title,
  big,
  sub,
  children,
}: {
  title: string
  big: ReactNode
  sub: string
  children: ReactNode
}) {
  return (
    <Box title={title}>
      <div className='flex flex-col px-4 pt-1 pb-4'>
        <div>
          <b className='text-[22px] font-medium tabular-nums'>{big}</b>{' '}
          <span className='text-[13px] text-muted-foreground'>{sub}</span>
        </div>
        {children}
      </div>
    </Box>
  )
}

const link = 'cursor-pointer border-0 bg-transparent p-0 text-[13px] text-brand hover:underline'

export function OverviewPage(p: Props) {
  return (
    <>
      <PageHeader
        title='Overview'
        description='State of the whole installation.'
        actions={p.range}
      />
      <Stats items={p.stats} />
      <div className='mt-6'>
        <Box title='Activity across the installation'>
          <MetricTabs six items={p.metricTabs} active={p.metric} onSelect={p.onMetric} />
          <Chart pts={p.pts} unit={p.unit} lab={p.lab} full={p.full} className='mx-2 mt-3 mb-2' />
        </Box>
      </div>
      <div className='mt-6 grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4'>
        <Tile title='Staff actions' big={p.tiles.actionTotal} sub='in this range'>
          <BarStrip
            items={p.tiles.actions.map((a) => ({ value: a.v, tip: `${fD(a.t)} · ${a.v} actions` }))}
            highlight={p.tiles.actions.length - 1}
          />
        </Tile>
        <Tile
          title='vCPU reserved'
          big={p.tiles.cpuShare === null ? '—' : `${p.tiles.cpuShare}%`}
          sub='across data planes, now'
        >
          <div className='mt-auto h-1 overflow-hidden rounded-xs bg-secondary'>
            <i className='block h-full bg-brand' style={{ width: `${p.tiles.cpuShare ?? 0}%` }} />
          </div>
        </Tile>
        <Tile title='Provisioning time' big={p.tiles.provisioningMedian} sub='median in this range'>
          {p.tiles.provisioning.length > 1 ? <Sparkline pts={p.tiles.provisioning} /> : null}
        </Tile>
      </div>
      <div className='mt-6 grid grid-cols-[minmax(0,1fr)_360px] gap-6 max-[1100px]:grid-cols-1'>
        <div className='grid content-start gap-6'>
          <Box title='Open signals'>
            {p.signals.length ? null : <EmptyRow>No open signal.</EmptyRow>}
            <ListGroup>
              {p.signals.map((s) => (
                <li
                  key={s.id}
                  className='flex items-center gap-3 border-b border-border px-4 py-3 text-[13.5px] last:border-b-0'
                >
                  <Icon
                    name={s.tone === 'er' ? 'alert' : 'tri'}
                    className={cn('size-4', s.tone === 'er' ? 'text-er' : 'text-wa')}
                  />
                  <span className='min-w-0 flex-1'>
                    <span className='font-medium'>{s.title}</span>
                    <span className='block text-[12.5px]/[18px] text-subtle'>{s.detail}</span>
                  </span>
                  <Button size='sm' onClick={() => p.onOpenDataPlane(s.dataPlane)}>
                    Open
                  </Button>
                </li>
              ))}
            </ListGroup>
          </Box>
          <Box
            title='Fleet versions'
            actions={
              <button type='button' className={link} onClick={() => p.onNavigate('releases')}>
                Releases
              </button>
            }
          >
            <div className='grid gap-4 p-4'>
              {p.versions.map((v) => (
                <div key={v.version}>
                  <div className='mb-1.5 flex justify-between gap-3 text-[13.5px]'>
                    <span className='font-mono text-[12.5px]'>{v.version}</span>
                    <span className='text-muted-foreground tabular-nums'>
                      {v.deployments} deployments
                    </span>
                  </div>
                  <div className='h-1 overflow-hidden rounded-xs bg-secondary'>
                    <i
                      className='block h-full bg-brand'
                      style={{ width: `${(v.deployments / p.fleetTotal) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Box>
        </div>
        <div className='grid content-start gap-6'>
          <Box
            title='Capacity'
            actions={
              <button type='button' className={link} onClick={() => p.onNavigate('dataplanes')}>
                All
              </button>
            }
          >
            {p.capacity.length ? (
              <Meters items={p.capacity} />
            ) : (
              <EmptyRow>No data plane yet.</EmptyRow>
            )}
          </Box>
          <Box
            title='Latest staff actions'
            actions={
              <button type='button' className={link} onClick={() => p.onNavigate('trail')}>
                Trail
              </button>
            }
          >
            <ListGroup>
              {p.staffActions.map((a, i) => (
                <ListItem key={i} name={a.who} detail={a.what} time={a.when} />
              ))}
            </ListGroup>
            {p.staffActions.length ? null : <EmptyRow>No staff action yet.</EmptyRow>}
          </Box>
        </div>
      </div>
    </>
  )
}
