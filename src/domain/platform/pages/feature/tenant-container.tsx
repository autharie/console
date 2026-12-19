import { useParams } from '@tanstack/react-router'

import { useOrganisationRevenue } from '@/api/organisation-revenue.api'
import {
  platformActions,
  useCanActOnTenant,
  useFlags,
  usePlatformDeployments,
  useTenant,
  useTenantCadence,
  useTenantLimits,
  useTenantOffers,
  useTenantQuotas,
} from '@/api/platform.api'
import { EmptyState, paginate } from '@/components/mockup'
import { confirmByKey, toast } from '@/components/mockup/layer'
import { go, platformPath } from '@/lib/nav'
import { currentPlan } from '../../adapters/plan'
import { OFFER_ROWS } from '../../adapters/offer'
import { FLAGS_PER_PAGE, effectiveValue, matchesText, valueFor } from '../../flags'
import { attempt } from '../../notify'
import { parseTenantSearch, type FlagFilter, type TenantTab } from '../../search'
import type { FlagValue } from '../../types'
import { TenantFlags } from '../ui/features-page'
import { OrganisationRevenuePage } from '../ui/organisation-revenue-page'
import {
  TenantCadence,
  TenantPage,
  TenantQuotas,
  type TenantDeploymentRow,
} from '../ui/tenant-page'
import { gate } from './gate'
import { useSearchState } from './use-search-state'

const FILTERS: ReadonlyArray<string> = ['all', 'ov', 'on', 'off']

export function TenantContainer() {
  const { organisationId } = useParams({ strict: false }) as { organisationId?: string }
  const { search, update } = useSearchState(parseTenantSearch)
  const tenantQuery = useTenant(organisationId ?? '')
  const tenant = tenantQuery.data
  const deploymentsQuery = usePlatformDeployments()
  const flagsQuery = useFlags()
  const platformDeployments = deploymentsQuery.data ?? []
  const flags = flagsQuery.data ?? []
  const offers = useTenantOffers(organisationId ?? '').data
  const limits = useTenantLimits(organisationId ?? '').data ?? []
  const quotasQuery = useTenantQuotas(organisationId ?? '')
  const canActOnTenant = useCanActOnTenant()
  const cadenceQuery = useTenantCadence(organisationId ?? '', canActOnTenant)
  const tab: TenantTab = search.tab ?? 'deployments'
  const revenueQuery = useOrganisationRevenue(organisationId ?? '', tab === 'revenue')

  const state = gate(tenantQuery, deploymentsQuery)
  if (state) return state
  if (!tenant) return <EmptyState>Organisation not found.</EmptyState>

  const deployments: TenantDeploymentRow[] = platformDeployments
    .filter((d) => d.organisationId === tenant.id)
    .map((d) => ({
      id: d.id,
      name: d.name,
      dataPlane: d.dataPlane,
      offer: d.offer,
      status: d.status,
      label: d.label,
      lastArchive: d.lastArchive,
    }))

  const filter = FILTERS.includes(search.f ?? 'all') ? (search.f ?? 'all') : 'all'
  const q = (search.q ?? '').trim().toLowerCase()
  const matches = flags.filter(
    (f) =>
      matchesText(q, f.key, f.description) &&
      (filter === 'all' ||
        (filter === 'ov' && f.overrides[tenant.id]) ||
        (filter === 'on' && effectiveValue(f, tenant.id)) ||
        (filter === 'off' && !effectiveValue(f, tenant.id)))
  )
  const page = paginate(matches, search.page ?? 1, FLAGS_PER_PAGE)

  const setValue = async (key: string, value: FlagValue) => {
    await attempt(async () => {
      await platformActions.setFlagValue(key, tenant.id, value)
      toast(`${key}: ${tenant.name} ${value === 'def' ? 'follows the default' : `set ${value}`}`)
    })
  }

  return (
    <TenantPage
      tenant={tenant}
      tab={tab}
      onTab={(next) =>
        update({
          tab: next === 'deployments' ? undefined : next,
          q: undefined,
          f: undefined,
          page: undefined,
        })
      }
      onBack={() => go(platformPath('organisations'))}
      onDeployment={(d) => go(platformPath(`deployments/${d.id}`))}
      onBehalf={() => confirmByKey(`behalf:${tenant.id}`)}
      onSuspend={() => confirmByKey(`suspend:${tenant.id}`)}
      onReactivate={() => toast(`${tenant.name} reactivated`)}
      deployments={deployments}
      offers={OFFER_ROWS.map((o, i) => ({
        name: o.name,
        price: o.price,
        available: (offers ?? [])[i] ?? false,
      }))}
      onOffer={(index, on) => void attempt(() => platformActions.setOffer(tenant.id, index, on))}
      limits={limits}
      onSaveLimits={(values) =>
        void attempt(async () => {
          const { saved, failed } = await platformActions.saveLimits(tenant.id, values)
          if (!failed.length) {
            toast('Limits saved, logged in Trail')
            return
          }
          const keys = failed.map((f) => f.key).join(', ')
          toast(
            `${saved.length ? `Saved ${saved.join(', ')}. ` : ''}Not saved: ${keys} (${failed[0].message})`
          )
        })
      }
      quotas={
        gate(quotasQuery) ?? (
          <TenantQuotas
            rows={quotasQuery.data ?? []}
            onSave={(kind, raw) =>
              void attempt(async () => {
                await platformActions.setQuota(tenant.id, kind, raw)
                toast(`${kind} limit saved, logged in Trail`)
              })
            }
          />
        )
      }
      currentPlan={currentPlan(tenant.plan)}
      onChangePlan={(plan) =>
        attempt(async () => {
          await platformActions.changePlan(tenant.id, plan)
          toast(`${tenant.name} moved to ${plan}`)
        })
      }
      cadence={
        canActOnTenant
          ? (gate(cadenceQuery) ?? (
              <TenantCadence
                view={cadenceQuery.data}
                onChange={(cadence) =>
                  attempt(async () => {
                    await platformActions.setCadence(tenant.id, cadence)
                    toast(`${tenant.name} billing ${cadence} from next month`)
                  })
                }
              />
            ))
          : null
      }
      revenue={
        gate(revenueQuery) ??
        (revenueQuery.data ? (
          <OrganisationRevenuePage
            view={revenueQuery.data}
            onDeployment={(id) => go(platformPath(`deployments/${id}`))}
          />
        ) : null)
      }
      features={
        gate(flagsQuery) ?? (
          <TenantFlags
            rows={page.rows.map((f) => ({
              flag: f,
              effective: effectiveValue(f, tenant.id),
              overridden: Boolean(f.overrides[tenant.id]),
              value: valueFor(f, tenant.id),
            }))}
            overrides={flags.filter((f) => f.overrides[tenant.id]).length}
            flagCount={flags.length}
            tenantName={tenant.name}
            q={search.q ?? ''}
            onQ={(value) => update({ q: value || undefined }, { replace: true, resetPage: true })}
            filter={filter}
            onFilter={(value) =>
              update(
                { f: value === 'all' ? undefined : (value as FlagFilter) },
                { resetPage: true }
              )
            }
            onSet={(key, value) => void setValue(key, value)}
            page={search.page ?? 1}
            pageSize={FLAGS_PER_PAGE}
            total={page.total}
            onPage={(next) => update({ page: next === 1 ? undefined : next })}
          />
        )
      }
    />
  )
}
