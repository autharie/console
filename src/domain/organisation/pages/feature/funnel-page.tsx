import { useState } from 'react'

import { useCan, useLatestRelease, useOrgTiers } from '@/api/organisation.api'
import { useAddDeployment, useRegions, useTiers } from '@/api/shared.api'
import { toast } from '@/components/mockup/layer'
import { rememberCreated } from '@/domain/deployment/logic/admin-account'
import { deploymentPath, go, orgPath } from '@/lib/nav'

import { deploymentRequest } from '../../adapters/funnel'
import { PERM, missingPermissionMessage } from '../../adapters/permissions'
import type { FunnelDraft } from '../../types'
import { FunnelView, type FunnelStep } from '../ui/funnel-view'
import { toastError } from './toast-error'
import { useOrgPage } from './use-org-page'

const INITIAL: FunnelDraft = { name: 'acme-eu-2', region: '', tier: 'Business', mau: 10000 }

const sanitizeName = (value: string) => value.toLowerCase().replace(/[^a-z0-9-]/g, '')

const blockedReason = (allowed: boolean, noRelease: boolean) => {
  if (!allowed) return missingPermissionMessage('create deployments')
  if (noRelease)
    return 'No FerrisKey release is available on this installation yet. An operator can publish one in Platform, Releases.'
  return undefined
}

export function FunnelPage() {
  const { orgId, search, update } = useOrgPage('deployments/new')
  const regionsQuery = useRegions()
  const regions = regionsQuery.data ?? []
  const tiers = useTiers().data
  const apiTiers = useOrgTiers(orgId).data ?? []
  const release = useLatestRelease()
  const latest = release.data ?? null
  const canCreate = useCan(orgId, PERM.createInstances)
  const addDeployment = useAddDeployment()
  const [draft, setDraft] = useState<FunnelDraft>(INITIAL)
  const step: FunnelStep = search.step ?? 1

  if (!tiers) return null

  const patch = (next: Partial<FunnelDraft>) => setDraft((c) => ({ ...c, ...next }))

  const create = () => {
    if (addDeployment.isPending) return
    const request = deploymentRequest(orgId, draft, latest, apiTiers)
    if (!request) return toast('The latest release is still loading, try again in a moment')
    addDeployment.mutate(request, {
      onSuccess: (created) => {
        if (created) rememberCreated(created.id)
        go(created ? deploymentPath(orgId, created.id, 'overview') : orgPath(orgId, 'deployments'))
        toast(`${draft.name} is being created`)
      },
      onError: toastError,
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
      version={latest}
      submitting={addDeployment.isPending}
      canCreate={canCreate && latest !== null}
      blockedReason={blockedReason(canCreate, release.isSuccess && latest === null)}
      onName={(name) => patch({ name: sanitizeName(name) })}
      onRegion={(region) => patch({ region })}
      onTier={(tier) => patch({ tier })}
      onMau={(mau) => patch({ mau })}
      onNext={next}
      onBack={back}
    />
  )
}
