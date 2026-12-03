import { useState } from 'react'

import { useAddDeployment, useRegions, useTiers } from '@/api/shared.api'
import { toast } from '@/components/mockup/layer'
import { deploymentPath, go } from '@/lib/nav'
import type { Deployment } from '@/domain/shared/types'

import type { FunnelDraft } from '../../types'
import { FunnelView, type FunnelStep } from '../ui/funnel-view'
import { useOrgPage } from './use-org-page'

const INITIAL: FunnelDraft = { name: 'acme-eu-2', region: 'fr-par', tier: 'Business', mau: 8000 }

const sanitizeName = (value: string) => value.toLowerCase().replace(/[^a-z0-9-]/g, '')

export function FunnelPage() {
  const { orgId, search, update } = useOrgPage('deployments/new')
  const regions = useRegions().data
  const tiers = useTiers().data
  const addDeployment = useAddDeployment()
  const [draft, setDraft] = useState<FunnelDraft>(INITIAL)
  const step: FunnelStep = search.step ?? 1

  if (!regions || !tiers) return null

  const patch = (next: Partial<FunnelDraft>) => setDraft((c) => ({ ...c, ...next }))

  const create = () => {
    const region = regions.find((r) => r.key === draft.region) ?? regions[0]
    const tier = tiers.find((t) => t.name === draft.tier) ?? tiers[0]
    const deployment: Deployment = {
      id: crypto.randomUUID(),
      orgId,
      name: draft.name,
      status: 'in',
      label: 'Provisioning',
      region: region.city,
      dataPlane: region.dataPlane,
      plan: tier.name,
      version: '0.9.2',
      mau: 0,
      maxMau: tier.includedMau,
      realms: 0,
      updated: 'Just now',
      updatedBy: 'Nathael B.',
    }
    addDeployment.mutate(deployment, {
      onSuccess: () => {
        go(deploymentPath(orgId, deployment.id, 'overview'))
        toast(`${draft.name} is being created`)
      },
    })
  }

  const next = () => {
    if (step === 1 && !draft.name) return toast('Name is required')
    if (step === 3) return create()
    update({ step: (step + 1) as 2 | 3 })
  }

  const back = () => update({ step: step === 2 ? undefined : 2 })

  return (
    <FunnelView
      orgId={orgId}
      step={step}
      draft={draft}
      tiers={tiers}
      regions={regions}
      onName={(name) => patch({ name: sanitizeName(name) })}
      onRegion={(region) => patch({ region })}
      onTier={(tier) => patch({ tier })}
      onMau={(mau) => patch({ mau })}
      onNext={next}
      onBack={back}
    />
  )
}
