import type { ReactNode } from 'react'

import { Box, Callout, Field, Icon, RowList } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { buildsItsCluster, hostingLabel } from '@/domain/offers/adapters/hosting'
import { formatEuros, unitLabel } from '@/domain/offers/adapters/price'
import type { CatalogueOffer } from '@/domain/offers/types'
import { orgPath } from '@/lib/nav'

import {
  regionLabel,
  type Picks,
  type Placement,
  type ProviderChoice,
} from '../../adapters/placement'
import { PlacementPanel } from './placement-panel'

import { StepIndicator } from './step-indicator'

export type FunnelStep = 1 | 2 | 3

type FunnelViewProps = {
  orgId: string
  step: FunnelStep
  name: string
  offers: ReadonlyArray<CatalogueOffer>
  offer: CatalogueOffer | undefined
  providers: ReadonlyArray<ProviderChoice>
  picks: Picks
  placement: Placement
  version: string | null
  submitting?: boolean
  canCreate?: boolean
  blockedReason?: string
  onName: (name: string) => void
  onPick: (patch: Partial<Picks>) => void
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
    title: 'Plan',
    description: 'Choose the offer, the provider and the region of this deployment.',
  },
  3: {
    label: 'Summary',
    title: 'Review',
    description: 'Provisioning takes about 4 minutes.',
  },
}

const STEP_LIST = [STEPS[1], STEPS[2], STEPS[3]].map((s) => ({ title: s.label }))

const priceOf = (offer: CatalogueOffer) =>
  offer.priceIncludingTaxMinor === 0 ? 'Free' : `${formatEuros(offer.priceIncludingTaxMinor)} TTC`

function GeneralStep({ name, onName }: FunnelViewProps) {
  return (
    <Field
      label='Name'
      hint={
        <>
          Available at <span className='font-mono'>{name || 'name'}.autharie.cloud</span> until you
          add your domain.
        </>
      }
    >
      <Input
        aria-label='Name'
        value={name}
        spellCheck={false}
        onChange={(e) => onName(e.target.value)}
      />
    </Field>
  )
}

function PlanStep({ offers, offer, providers, picks, placement, onPick }: FunnelViewProps) {
  return (
    <div className='relative grid gap-6'>
      <PlacementPanel
        offers={offers}
        providers={providers}
        picks={picks}
        placement={placement}
        onPick={onPick}
      />
      {offer ? (
        <aside
          aria-label='Price'
          className='grid gap-3 rounded-md border border-border bg-surface p-4 xl:absolute xl:top-0 xl:left-full xl:ml-6 xl:w-[280px]'
        >
          <span className='text-[12.5px] text-subtle'>You will be billed</span>
          <b className='text-2xl font-medium tabular-nums'>
            {offer.priceIncludingTaxMinor === 0
              ? 'Free'
              : formatEuros(offer.priceIncludingTaxMinor)}
            {offer.priceIncludingTaxMinor === 0 ? null : (
              <span className='text-[13px] font-normal text-muted-foreground'> TTC / month</span>
            )}
          </b>
          <span className='text-[13px] font-medium'>{offer.name}</span>
          <RowList
            rows={[
              {
                label: 'Base',
                value: priceOf(offer),
              },
              { label: 'Unit', value: unitLabel(offer.unit) },
            ]}
          />
          <span className='text-[12px] text-subtle'>VAT included (TTC)</span>
        </aside>
      ) : null}
    </div>
  )
}

function SummaryStep({
  name,
  offer,
  placement,
  providers,
  version,
  canCreate,
  blockedReason,
}: FunnelViewProps) {
  return (
    <>
      <Box>
        <RowList
          rows={[
            { label: 'Name', value: <span className='font-mono'>{name}</span> },
            { label: 'Plan', value: offer?.name ?? '' },
            { label: 'Hosting', value: offer ? hostingLabel(offer.profile) : '' },
            {
              label: 'Price',
              value: offer ? `${priceOf(offer)} / month · ${unitLabel(offer.unit)}` : '',
            },
            {
              label: 'Provider',
              value: providers.find((p) => p.id === placement.provider)?.name ?? '',
            },
            { label: 'Region', value: placement.region ? regionLabel(placement.region) : '' },
            { label: 'Version', value: version ? `FerrisKey ${version}` : 'Latest available' },
          ]}
        />
      </Box>
      {offer && buildsItsCluster(offer.profile) ? (
        <Callout tone='in' icon='info' className='mt-3'>
          A dedicated cluster is created for this deployment. It takes several minutes before the
          deployment is ready.
        </Callout>
      ) : null}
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
          <p className='m-0 mb-6 text-muted-foreground'>
            {step === 3 && props.offer && buildsItsCluster(props.offer.profile)
              ? 'Check the deployment before it is created.'
              : copy.description}
          </p>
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
            disabled={
              props.submitting ||
              (step === 3 && props.canCreate === false) ||
              (step === 2 && !props.placement.ready)
            }
            onClick={props.onNext}
          >
            {step < 3 ? 'Continue' : 'Create deployment'}
          </Button>
        </div>
      </div>
    </div>
  )
}
