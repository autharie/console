import { useParams } from '@tanstack/react-router'
import type { Schemas } from '@/api/api.client'
import { useGetTenantFeatureViews, useSetFeatureOverride } from '@/api/feature.api'
import { useGetEstate, useGetTenants, useMoveTenantPlan } from '@/api/platform.api'
import { overrideOf } from '@/domain/features/choice'
import { TenantFeatures } from '@/domain/features/pages/ui/tenant-features'
import { PageTenantDetail } from '../ui/page-tenant-detail'
import { useBackupAsk } from './use-backup-ask'

const PLAN_BY_NAME: Record<string, Schemas.Plan> = {
  free: 'Free',
  starter: 'Starter',
  business: 'Business',
  enterprise: 'Enterprise',
}

export default function PageTenantDetailFeature() {
  const { organisationId } = useParams({ strict: false }) as { organisationId: string }
  const tenants = useGetTenants()
  const estate = useGetEstate()
  const features = useGetTenantFeatureViews(organisationId)
  const movePlan = useMoveTenantPlan()
  const setOverride = useSetFeatureOverride()
  const tenant = (tenants.data ?? []).find(({ organisation }) => organisation.id === organisationId)

  const ask = useBackupAsk(
    (row) =>
      `${row.deployment.name}: the data plane has been told. The archive appears in that deployment's backups once it reports one.`
  )

  const moveToPlan = (plan: string) => {
    ask.setOutcome(undefined)
    movePlan.mutate(
      { organisationId, plan: PLAN_BY_NAME[plan] },
      {
        onSuccess: (refusal) =>
          ask.setOutcome(
            refusal ? { ok: false, message: refusal } : { ok: true, message: `Moved to ${plan}.` }
          ),
      }
    )
  }

  return (
    <PageTenantDetail
      tenant={
        tenant && {
          ...tenant,
          organisation: {
            ...tenant.organisation,
            plan: tenant.organisation.plan.toLowerCase() as Schemas.Plan,
          },
        }
      }
      deployments={(estate.data ?? []).filter((row) => row.organisation.id === organisationId)}
      isLoading={tenants.isLoading || estate.isLoading}
      asking={ask.asking}
      onAskForBackup={ask.askFor}
      outcome={ask.outcome}
      canAct
      onMoveToPlan={moveToPlan}
      moving={movePlan.isPending}
      features={
        <TenantFeatures
          features={features.data ?? []}
          isLoading={features.isLoading}
          canChange
          pending={setOverride.isPending ? setOverride.variables?.feature : undefined}
          onChoose={(feature, choice) =>
            setOverride.mutate({ organisationId, feature, enabled: overrideOf(choice) })
          }
        />
      }
    />
  )
}
