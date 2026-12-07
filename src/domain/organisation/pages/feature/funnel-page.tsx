import { useState } from 'react'

import { toast } from '@/components/mockup/layer'

import { chosenOffer, sanitizeName } from '../../adapters/funnel'
import { FunnelView, type FunnelStep } from '../ui/funnel-view'
import { useCreateDeployment } from './use-create-deployment'
import { useOrgPage } from './use-org-page'

export function FunnelPage() {
  const { orgId, search, update } = useOrgPage('deployments/new')
  const { offers, latest, blocked, canCreate, pending, create } = useCreateDeployment(orgId)
  const [name, setName] = useState('')
  const [offerCode, setOfferCode] = useState('')
  const step: FunnelStep = search.step ?? 1
  const offer = chosenOffer(offers, offerCode)

  const next = () => {
    if (step === 1 && !name) return toast('Name is required')
    if (step === 3) return create(name, offer, () => undefined)
    update({ step: (step + 1) as 2 | 3 })
  }

  const back = () => update({ step: step === 2 ? undefined : 2 })

  return (
    <FunnelView
      orgId={orgId}
      step={step}
      name={name}
      offers={offers}
      offer={offer}
      version={latest}
      submitting={pending}
      canCreate={canCreate && latest !== null && !blocked}
      blockedReason={blocked}
      onName={(value) => setName(sanitizeName(value))}
      onOffer={setOfferCode}
      onNext={next}
      onBack={back}
    />
  )
}
