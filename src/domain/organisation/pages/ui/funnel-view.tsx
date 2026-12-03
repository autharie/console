import type { ReactNode } from 'react'

import { Box, Callout, Field, Icon, RowList } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { orgPath } from '@/lib/nav'
import { fmt } from '@/lib/seeded'
import type { Region, Tier } from '@/domain/shared/types'

import { effectiveRegion, estimateCost, isRegionAvailable } from '../../adapters/funnel'
import type { FunnelDraft } from '../../types'
import { OptionCards } from './form-parts'
import { PlanColumns } from './plan-columns'
import { UserScale } from './user-scale'
import { StepIndicator } from './step-indicator'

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
  blockedReason?: string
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
    title: 'Name',
    description: 'Pick a name for the deployment. It is fixed after creation.',
  },
  2: {
    label: 'Plan',
    title: 'Plan and region',
    description:
      "Choose a plan and where users' data is stored. The region is fixed after creation; you can change plan at any time.",
  },
  3: {
    label: 'Summary',
    title: 'Review',
    description: 'Provisioning takes about 4 minutes.',
  },
}

const STEP_LIST = [STEPS[1], STEPS[2], STEPS[3]].map((s) => ({ title: s.label }))

function GeneralStep({ draft, onName }: FunnelViewProps) {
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
    </>
  )
}

function PlanStep({ draft, tiers, regions, onTier, onMau, onRegion }: FunnelViewProps) {
  const tier = tiers.find((t) => t.name === draft.tier) ?? tiers[0]
  const estimate = estimateCost(tier, draft.mau)
  return (
    <div className='relative grid gap-6'>
      <div className='grid gap-9'>
        <UserScale mau={draft.mau} onChange={onMau} />
        <PlanColumns tiers={tiers} mau={draft.mau} value={draft.tier} onValueChange={onTier} />
        <Field label='Region'>
          {regions.length ? (
            <OptionCards
              options={regions.map((r) => {
                const open = isRegionAvailable(tier, tiers, r.key)
                return {
                  value: r.key,
                  title: r.city,
                  hint: open
                    ? `Data stored in ${r.country}`
                    : `Not available with ${tier.name} (SLA ${tier.sla})`,
                  mono: r.dataPlane,
                  disabled: !open,
                }
              })}
              value={effectiveRegion(tier, tiers, regions, draft.region)?.key ?? ''}
              onValueChange={onRegion}
            />
          ) : (
            <Callout tone='in' icon='info'>
              No region is served yet. Autharie places the deployment where there is room.
            </Callout>
          )}
        </Field>
      </div>
      <aside
        aria-label='Estimated cost'
        className='grid gap-3 rounded-md border border-border bg-surface p-4 xl:absolute xl:top-0 xl:left-full xl:ml-6 xl:w-[280px]'
      >
        <span className='text-[12.5px] text-subtle'>You will be billed</span>
        <b className='text-2xl font-medium tabular-nums'>
          {estimate.custom ? 'Custom' : `€${fmt(Math.round(estimate.total))}`}
          {estimate.custom ? null : (
            <span className='text-[13px] font-normal text-muted-foreground'> / month</span>
          )}
        </b>
        <span className='text-[13px] font-medium'>{tier.name}</span>
        {estimate.custom ? (
          <span className='text-[12.5px] text-subtle'>Quoted by sales</span>
        ) : (
          <RowList
            rows={[
              { label: 'Base', value: `€${estimate.base}` },
              {
                label: `${fmt(estimate.extraMau)} extra MAU × €${tier.overagePerMau}`,
                value: `€${fmt(Math.round(estimate.extraCost))}`,
              },
            ]}
          />
        )}
        {estimate.custom ? null : <span className='text-[12px] text-subtle'>Excl. VAT</span>}
      </aside>
    </div>
  )
}

function SummaryStep({
  draft,
  tiers,
  regions,
  version,
  canCreate,
  blockedReason,
}: FunnelViewProps) {
  const tier = tiers.find((t) => t.name === draft.tier) ?? tiers[0]
  const region = effectiveRegion(tier, tiers, regions, draft.region)
  const placement = region ? `${region.city} (${region.dataPlane})` : 'Chosen by Autharie'
  return (
    <>
      <Box>
        <RowList
          rows={[
            { label: 'Name', value: <span className='font-mono'>{draft.name}</span> },
            { label: 'Region', value: placement },
            { label: 'Plan', value: draft.tier },
            { label: 'Version', value: version ? `FerrisKey ${version}` : 'Latest available' },
            { label: 'Backups', value: 'Daily, kept 30 days' },
            { label: 'Maintenance window', value: 'Sunday 03:00–05:00' },
          ]}
        />
      </Box>
      {canCreate === false && blockedReason ? (
        <Callout tone='wa' icon='info' className='mt-3'>
          {blockedReason}
        </Callout>
      ) : null}
    </>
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
      <div className='flex-1 px-4 pt-8 pb-[120px]'>
        <div key={step} className='mx-auto max-w-[712px] animate-page-in'>
          <div className='mb-8'>
            <StepIndicator steps={STEP_LIST} current={step - 1} />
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
