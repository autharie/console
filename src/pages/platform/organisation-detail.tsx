import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import type { Schemas } from '@/api/api.client'
import { ESTATE } from '@/data/platform/estate'
import { overrideOf } from '@/domain/features/choice'
import { TenantFeatures } from '@/domain/features/pages/ui/tenant-features'
import type { Feature } from '@/domain/features/types/feature'
import { PageTenantDetail } from '@/domain/platform/pages/ui/page-tenant-detail'
import {
  moveTenantPlan,
  setFeatureOverride,
  useTenantFeatureViews,
  useTenants,
} from './platform-store'
import { useBackupAsk } from './use-backup-ask'

const PLAN_BY_NAME: Record<string, Schemas.Plan> = {
  free: 'Free',
  starter: 'Starter',
  business: 'Business',
  enterprise: 'Enterprise',
}

export function PlatformOrganisationDetailPage() {
  const { organisationId } = useParams({ strict: false }) as { organisationId: string }
  const tenant = useTenants().find(({ organisation }) => organisation.id === organisationId)
  const features = useTenantFeatureViews(organisationId)

  const ask = useBackupAsk(
    (row) =>
      `${row.deployment.name}: the data plane has been told. The archive appears in that deployment's backups once it reports one.`
  )
  const [moving, setMoving] = useState(false)
  const [pendingFeature, setPendingFeature] = useState<Feature>()

  const moveToPlan = (plan: string) => {
    ask.setOutcome(undefined)
    setMoving(true)

    window.setTimeout(() => {
      const refusal = moveTenantPlan(organisationId, PLAN_BY_NAME[plan])

      ask.setOutcome(
        refusal ? { ok: false, message: refusal } : { ok: true, message: `Moved to ${plan}.` }
      )
      setMoving(false)
    }, 500)
  }

  return (
    <PageTenantDetail
      // The plan menu lists lowercase names while the schema spells them with
      // a capital, so it is handed its own spelling to show the current plan.
      tenant={
        tenant && {
          ...tenant,
          organisation: {
            ...tenant.organisation,
            plan: tenant.organisation.plan.toLowerCase() as Schemas.Plan,
          },
        }
      }
      deployments={ESTATE.filter((row) => row.organisation.id === organisationId)}
      isLoading={false}
      asking={ask.asking}
      onAskForBackup={ask.askFor}
      outcome={ask.outcome}
      canAct
      onMoveToPlan={moveToPlan}
      moving={moving}
      features={
        <TenantFeatures
          features={features}
          isLoading={false}
          canChange
          pending={pendingFeature}
          onChoose={(feature, choice) => {
            setPendingFeature(feature)

            window.setTimeout(() => {
              setFeatureOverride(organisationId, feature, overrideOf(choice))
              setPendingFeature(undefined)
            }, 350)
          }}
        />
      }
    />
  )
}
