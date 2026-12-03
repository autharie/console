import type { ReactNode } from 'react'

import { Box, Callout, Field, Icon, Logo, RowList } from '@/components/mockup'
import { openNotes } from '@/components/mockup/layer'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { orgPath } from '@/lib/nav'
import { fmt } from '@/lib/seeded'
import type { Region, Tier } from '@/domain/shared/types'

import type { FunnelDraft } from '../../types'
import { OptionCards } from './form-parts'

export type FunnelStep = 1 | 2 | 3

type FunnelViewProps = {
  orgId: string
  step: FunnelStep
  draft: FunnelDraft
  tiers: ReadonlyArray<Tier>
  regions: ReadonlyArray<Region>
  version: string | null
  submitting?: boolean
  canCreate?: boolean
  onName: (name: string) => void
  onRegion: (region: string) => void
  onTier: (tier: string) => void
  onMau: (mau: number) => void
  onNext: () => void
  onBack: () => void
}

type StepCopy = { label: string; title: string; description: string }

const STEPS: Record<FunnelStep, StepCopy> = {
  1: {
    label: 'General',
    title: 'Name and region',
    description: "Pick a name and where users' data is stored. Both are fixed after creation.",
  },
  2: {
    label: 'Plan',
    title: 'Plan and volume',
    description: 'You can change plan at any time. Extra users are billed only if they happen.',
  },
  3: {
    label: 'Summary',
    title: 'Review',
    description: 'Provisioning takes about 4 minutes.',
  },
}

function GeneralStep({ draft, regions, onName, onRegion }: FunnelViewProps) {
  return (
    <>
      <Field
        label='Name'
        hint={
          <>
            Available at <span className='font-mono'>{draft.name || 'name'}.autharie.cloud</span>{' '}
            until you add your domain.
          </>
        }
      >
        <Input
          aria-label='Name'
          value={draft.name}
          spellCheck={false}
          onChange={(e) => onName(e.target.value)}
        />
      </Field>
      <Field label='Region'>
        <OptionCards
          options={regions.map((r) => ({
            value: r.key,
            title: r.city,
            hint: `Data stored in ${r.country}`,
            mono: r.dataPlane,
          }))}
          value={draft.region}
          onValueChange={onRegion}
        />
      </Field>
    </>
  )
}

function PlanStep({ draft, tiers, onTier, onMau }: FunnelViewProps) {
  const tier = tiers.find((t) => t.name === draft.tier) ?? tiers[0]
  const over = tier.includedMau ? Math.max(0, draft.mau - tier.includedMau) : 0
  const total = tier.basePrice + over * tier.overagePerMau
  return (
    <>
      <div className='mb-4'>
        <OptionCards
          options={tiers.map((t) => ({
            value: t.name,
            title: t.name,
            hint: (
              <>
                <span className='block'>
                  {t.basePrice ? `€${t.basePrice} / month` : 'Contact sales'}
                </span>
                <span className='block'>{t.blurb}</span>
              </>
            ),
          }))}
          value={draft.tier}
          onValueChange={onTier}
        />
      </div>
      <Field label={`Expected monthly active users: ${fmt(draft.mau)}`}>
        <input
          type='range'
          aria-label='Expected monthly active users'
          min={500}
          max={60000}
          step={500}
          value={draft.mau}
          onChange={(e) => onMau(Number(e.target.value))}
          className='w-full accent-brand'
        />
      </Field>
      <div className='mt-5 flex flex-wrap items-baseline justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3.5'>
        <span className='text-muted-foreground'>Estimated monthly cost</span>
        <b className='text-xl font-medium tabular-nums'>
          {tier.basePrice ? `€${fmt(Math.round(total))}` : 'Custom'}
        </b>
        <span className='w-full text-[12.5px] text-subtle'>
          {tier.basePrice
            ? `€${tier.basePrice} base${over ? ` + ${fmt(over)} extra MAU × €${tier.overagePerMau}` : ''}, excl. VAT`
            : 'Quoted by sales'}
        </span>
      </div>
      {over && draft.tier === 'Starter' ? (
        <Callout
          tone='in'
          icon='info'
          className='mt-2'
          actions={
            <Button size='sm' onClick={() => onTier('Business')}>
              Switch to Business
            </Button>
          }
        >
          Business is cheaper above about 7,800 MAU.
        </Callout>
      ) : null}
    </>
  )
}

function SummaryStep({ draft, regions, version }: FunnelViewProps) {
  const region = regions.find((r) => r.key === draft.region) ?? regions[0]
  return (
    <Box>
      <RowList
        rows={[
          { label: 'Name', value: <span className='font-mono'>{draft.name}</span> },
          { label: 'Region', value: `${region.city} (${region.dataPlane})` },
          { label: 'Plan', value: draft.tier },
          { label: 'Version', value: version ? `FerrisKey ${version}` : 'Latest available' },
          { label: 'Backups', value: 'Daily, kept 30 days' },
          { label: 'Maintenance window', value: 'Sunday 03:00–05:00' },
        ]}
      />
    </Box>
  )
}

const BODY: Record<FunnelStep, (props: FunnelViewProps) => ReactNode> = {
  1: (p) => <GeneralStep {...p} />,
  2: (p) => <PlanStep {...p} />,
  3: (p) => <SummaryStep {...p} />,
}

export function FunnelView(props: FunnelViewProps) {
  const { step, orgId } = props
  const copy = STEPS[step]
  return (
    <div className='flex min-h-full flex-col'>
      <div className='flex items-center gap-3 border-b border-border bg-surface px-4 py-3'>
        <NavLink
          dest={orgPath(orgId, 'overview')}
          aria-label='Autharie'
          className='flex size-7 text-brand [&_svg]:size-7'
        >
          <Logo />
        </NavLink>
        <h1 className='m-0 flex-1 text-sm font-medium'>Create deployment</h1>
        <button
          type='button'
          title='Notes de maquette'
          onClick={openNotes}
          className='mr-2 h-7 cursor-pointer rounded-md border border-dashed border-border-strong bg-transparent px-2.5 text-xs font-medium whitespace-nowrap text-subtle hover:border-brand-container hover:text-brand'
        >
          Notes
        </button>
        <Button size='sm-icon' variant='ghost' asChild>
          <NavLink dest={orgPath(orgId, 'deployments')} aria-label='Close'>
            <Icon name='x' />
          </NavLink>
        </Button>
      </div>
      <div className='h-[3px] bg-secondary'>
        <i
          className='block h-full bg-brand transition-[width] duration-200'
          style={{ width: `${(step / 3) * 100}%` }}
        />
      </div>
      <div className='flex-1 px-4 pt-10 pb-[120px]'>
        <div key={step} className='mx-auto max-w-[712px] animate-page-in'>
          <div className='mb-1.5 font-mono text-xs text-subtle'>
            Step {step} of 3 · {copy.label}
          </div>
          <h2 className='m-0 mb-1 text-xl/7 font-medium'>{copy.title}</h2>
          <p className='m-0 mb-6 text-muted-foreground'>{copy.description}</p>
          {BODY[step](props)}
        </div>
      </div>
      <div className='sticky bottom-0 border-t border-border bg-background px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))]'>
        <div className='mx-auto flex max-w-[712px] items-center gap-2'>
          {step > 1 ? (
            <Button onClick={props.onBack}>
              <Icon name='back' />
              Back
            </Button>
          ) : (
            <Button asChild>
              <NavLink dest={orgPath(orgId, 'deployments')}>Cancel</NavLink>
            </Button>
          )}
          <span className='flex-1' />
          <Button
            variant='pri'
            disabled={props.submitting || (step === 3 && props.canCreate === false)}
            onClick={props.onNext}
          >
            {step < 3 ? 'Continue' : 'Create deployment'}
          </Button>
        </div>
      </div>
    </div>
  )
}
