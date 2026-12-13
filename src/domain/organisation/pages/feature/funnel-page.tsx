import { useState } from 'react'

import { toast } from '@/components/mockup/layer'

import { sanitizeName } from '../../adapters/funnel'
import { FunnelView, type FunnelStep } from '../ui/funnel-view'
import { useCreateDeployment } from './use-create-deployment'
import { usePlacement } from './use-placement'
import { useOrgPage } from './use-org-page'

export function FunnelPage() {
  const { orgId, search, update } = useOrgPage('deployments/new')
  const { latest, blocked, canCreate, pending, create } = useCreateDeployment(orgId)
  const { offers, providers, picks, placement, onPick } = usePlacement(orgId)
  const [name, setName] = useState('')
  const step: FunnelStep = search.step ?? 1
  const { offer } = placement

  const next = () => {
    if (step === 1 && !name) return toast('Name is required')
    if (step === 2 && !placement.ready) return toast('Choose an offer, a provider and a region')
    if (step === 3) return create(name, placement, () => undefined)
    update({ step: (step + 1) as 2 | 3 })
  }

  const back = () => update({ step: step === 2 ? undefined : 2 })

  return (
    <FunnelView
      orgId={orgId}
      step={step}
      name={name}
      offers={offers}
      providers={providers}
      picks={picks}
      placement={placement}
      offer={offer}
      version={latest}
      submitting={pending}
      canCreate={canCreate && latest !== null && !blocked && placement.ready}
      blockedReason={blocked}
      onName={(value) => setName(sanitizeName(value))}
      onPick={onPick}
      onNext={next}
      onBack={back}
    />
  )
}
