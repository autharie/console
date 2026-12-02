import { useState } from 'react'
import type { Schemas } from '@/api/api.client'
import { brandingFor } from '@/data/deployment-extras/branding'
import { toBranding, type BrandingForm } from '@/domain/deployments/branding'
import { PageBranding } from '@/domain/deployments/pages/ui/page-branding'
import { keyedStore, useDeploymentId, useStore } from './store'

const brandingStore = keyedStore(brandingFor)

let actions = 100

/** The request moves through the same states the data plane reports for a real one. */
function follow(deploymentId: string, actionId: string) {
  const store = brandingStore(deploymentId)
  const move = (after: number, status: Schemas.ActionStatus) =>
    setTimeout(() => {
      store.update((current) =>
        current.state.request?.action_id === actionId
          ? {
              ...current,
              state: { ...current.state, request: { ...current.state.request, status } },
            }
          : current
      )
    }, after)

  move(1500, { Pulled: { agent_id: 'herald-fr-par-1', at: new Date().toISOString() } })
  move(3500, { Published: { at: new Date().toISOString() } })
}

export function BrandingPage() {
  const deploymentId = useDeploymentId()
  const store = brandingStore(deploymentId)
  const { tier, open, state } = useStore(store)
  const [saving, setSaving] = useState(false)

  const send = (branding: Schemas.Branding | null) => {
    if (saving) return
    setSaving(true)

    setTimeout(() => {
      actions += 1
      const actionId = `act_brand_${String(actions).padStart(4, '0')}`
      store.update((current) => ({
        ...current,
        state: {
          branding,
          request: { action_id: actionId, created_at: new Date().toISOString(), status: 'Pending' },
        },
      }))
      setSaving(false)
      follow(deploymentId, actionId)
    }, 500)
  }

  return (
    <PageBranding
      isLoading={false}
      feature={{ feature: 'branding', open }}
      tier={tier}
      state={state}
      isSaving={saving}
      onApply={(form: BrandingForm) => send(toBranding(form))}
      onReset={() => send(null)}
    />
  )
}
