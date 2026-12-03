import { useParams } from '@tanstack/react-router'

import {
  platformActions,
  useFlags,
  usePlatformDeployments,
  usePlatformTenants,
  useTenantOffers,
} from '@/api/platform.api'
import { confirmByKey, toast } from '@/components/mockup/layer'
import { paginate } from '@/components/mockup'
import { go, platformPath } from '@/lib/nav'
import { FLAGS_PER_PAGE, effectiveValue, matchesText, valueFor } from '../../flags'
import { parseTenantSearch, type FlagFilter, type TenantTab } from '../../search'
import type { FlagValue } from '../../types'
import { TenantFlags } from '../ui/features-page'
import { TenantPage, type TenantDeploymentRow } from '../ui/tenant-page'
import { useSearchState } from './use-search-state'

const OFFER_ROWS = [
  { name: 'Sandbox', price: '€0' },
  { name: 'Starter', price: '€49' },
  { name: 'Business', price: '€390' },
  { name: 'Enterprise', price: 'Custom' },
]

const FILTERS: ReadonlyArray<string> = ['all', 'ov', 'on', 'off']

export function TenantContainer() {
  const { organisationId } = useParams({ strict: false }) as { organisationId?: string }
  const { search, update } = useSearchState(parseTenantSearch)
  const tenants = usePlatformTenants()
  const tenant = tenants.data?.find((t) => t.id === organisationId)
  const platformDeployments = usePlatformDeployments().data ?? []
  const flags = useFlags().data ?? []
  const offers = useTenantOffers(organisationId ?? '').data
  const tab: TenantTab = search.tab ?? 'deployments'

  if (!tenant) return null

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
    await platformActions.setFlagValue(key, tenant.id, value)
    toast(`${key}: ${tenant.name} ${value === 'def' ? 'follows the default' : `set ${value}`}`)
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
      onBehalf={() => confirmByKey(`behalf:${tenant.id}`)}
      onSuspend={() => confirmByKey(`suspend:${tenant.id}`)}
      onReactivate={async () => {
        await platformActions.reactivateTenant(tenant.id)
        toast(`${tenant.name} reactivated`)
      }}
      deployments={deployments}
      offers={OFFER_ROWS.map((o, i) => ({ ...o, available: (offers ?? [])[i] ?? false }))}
      onOffer={(index, on) => void platformActions.setOffer(tenant.id, index, on)}
      onSaveLimits={() => toast('Limits saved, logged in Trail')}
      features={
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
            update({ f: value === 'all' ? undefined : (value as FlagFilter) }, { resetPage: true })
          }
          onSet={(key, value) => void setValue(key, value)}
          page={search.page ?? 1}
          pageSize={FLAGS_PER_PAGE}
          total={page.total}
          onPage={(next) => update({ page: next === 1 ? undefined : next })}
        />
      }
    />
  )
}
