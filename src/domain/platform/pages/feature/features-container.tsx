import { platformActions, useFlags, usePlatformTenants } from '@/api/platform.api'
import { paginate } from '@/components/mockup'
import { confirmByKey, openDialog, toast } from '@/components/mockup/layer'
import { go, platformPath, withSearch } from '@/lib/nav'
import {
  FLAGS_PER_PAGE,
  matchesText,
  overridesOff,
  overridesOn,
  tenantOverridesOff,
  tenantOverridesOn,
  effectiveValue,
  valueFor,
} from '../../flags'
import { setByLabel } from '../../adapters/feature'
import { attempt } from '../../notify'
import { parseFeaturesSearch, type FeaturesSearch, type FlagFilter } from '../../search'
import type { Flag, FlagValue } from '../../types'
import { FeaturesListPage, FeaturesOrgsPage, FlagDetailPage } from '../ui/features-page'
import type { FeatureView } from '../ui/flag-parts'
import { AssignDialog, NewFlagDialog } from './flag-dialogs'
import { gate } from './gate'
import { useSearchState, type SearchUpdate } from './use-search-state'

const asFilter = (value: string | undefined, allowed: ReadonlyArray<string>) =>
  value && allowed.includes(value) ? value : 'all'

export function FeaturesContainer() {
  const { search, update } = useSearchState(parseFeaturesSearch)
  const flagsQuery = useFlags()
  const tenantsQuery = usePlatformTenants()
  const flags = flagsQuery.data ?? []
  const tenants = tenantsQuery.data ?? []
  const q = (search.q ?? '').trim().toLowerCase()
  const page = search.page ?? 1
  const onPage = (next: number) => update({ page: next === 1 ? undefined : next })
  const onQ = (value: string) =>
    update({ q: value || undefined }, { replace: true, resetPage: true })
  const newFlag = () => openDialog(<NewFlagDialog existing={flags.map((f) => f.key)} />)
  const onView = (view: FeatureView) =>
    go(
      view === 'org'
        ? withSearch(platformPath('features'), { view: 'org' })
        : platformPath('features')
    )
  const detail = search.flag ? flags.find((f) => f.key === search.flag) : undefined

  const state = gate(flagsQuery, tenantsQuery)
  if (state) return state

  if (detail) {
    return (
      <FlagDetail
        flag={detail}
        search={search}
        update={update}
        q={q}
        onQ={onQ}
        page={page}
        onPage={onPage}
      />
    )
  }

  if (search.view === 'org') {
    const matches = tenants.filter((t) => matchesText(q, t.name, t.slug))
    const paged = paginate(matches, page, FLAGS_PER_PAGE)
    return (
      <FeaturesOrgsPage
        rows={paged.rows.map((t) => ({
          tenant: t,
          on: tenantOverridesOn(flags, t.id),
          off: tenantOverridesOff(flags, t.id),
        }))}
        q={search.q ?? ''}
        onQ={onQ}
        onView={onView}
        onNew={newFlag}
        onOpen={(t) => go(withSearch(platformPath(`organisations/${t.id}`), { tab: 'features' }))}
        page={page}
        pageSize={FLAGS_PER_PAGE}
        total={paged.total}
        onPage={onPage}
      />
    )
  }

  const filter = asFilter(search.f, ['on', 'off', 'ov'])
  const matches = flags.filter(
    (f) =>
      matchesText(q, f.key, f.description) &&
      (filter === 'all' ||
        (filter === 'on' && f.defaultOn) ||
        (filter === 'off' && !f.defaultOn) ||
        (filter === 'ov' && Object.keys(f.overrides).length > 0))
  )
  const paged = paginate(matches, page, FLAGS_PER_PAGE)
  return (
    <FeaturesListPage
      rows={paged.rows.map((f) => ({
        flag: f,
        on: overridesOn(f),
        off: overridesOff(f),
        rollout: tenants.filter((t) => effectiveValue(f, t.id)).length,
      }))}
      flagCount={flags.length}
      tenantCount={tenants.length}
      q={search.q ?? ''}
      onQ={onQ}
      filter={filter}
      onFilter={(value) =>
        update({ f: value === 'all' ? undefined : (value as FlagFilter) }, { resetPage: true })
      }
      onView={onView}
      onNew={newFlag}
      onOpen={(f) => update({ flag: f.key, q: undefined, f: undefined, page: undefined })}
      page={page}
      pageSize={FLAGS_PER_PAGE}
      total={paged.total}
      onPage={onPage}
    />
  )
}

type DetailProps = {
  flag: Flag
  search: FeaturesSearch
  update: SearchUpdate<FeaturesSearch>
  q: string
  onQ: (q: string) => void
  page: number
  onPage: (page: number) => void
}

function FlagDetail({ flag, search, update, q, onQ, page, onPage }: DetailProps) {
  const tenants = usePlatformTenants().data ?? []
  const filter = asFilter(search.f, ['on', 'off'])
  const nameOf = (id: string) => tenants.find((t) => t.id === id)
  const overrides = Object.entries(flag.overrides).flatMap(([id, o]) => {
    const tenant = nameOf(id)
    return tenant ? [{ tenant, o }] : []
  })
  const matches = overrides.filter(
    ({ tenant, o }) =>
      matchesText(q, tenant.name, tenant.slug) &&
      (filter === 'all' || (filter === 'on' && o.value) || (filter === 'off' && !o.value))
  )
  const paged = paginate(matches, page, FLAGS_PER_PAGE)

  const setValue = async (tenantId: string, value: FlagValue) => {
    await attempt(async () => {
      await platformActions.setFlagValue(flag.key, tenantId, value)
      const name = nameOf(tenantId)?.name ?? 'Organisation'
      toast(`${flag.key}: ${name} ${value === 'def' ? 'follows the default' : `set ${value}`}`)
    })
  }

  return (
    <FlagDetailPage
      flag={flag}
      followers={tenants.filter((t) => !flag.overrides[t.id]).length}
      overrideCount={overrides.length}
      rows={paged.rows.map(({ tenant, o }) => ({
        tenant,
        value: valueFor(flag, tenant.id),
        setBy: setByLabel(o),
      }))}
      q={search.q ?? ''}
      onQ={onQ}
      filter={filter}
      onFilter={(value) =>
        update({ f: value === 'all' ? undefined : (value as FlagFilter) }, { resetPage: true })
      }
      onBack={() => go(platformPath('features'))}
      onAssign={() => openDialog(<AssignDialog flag={flag} tenants={tenants} />)}
      onDelete={() => confirmByKey(`delflag:${flag.key}`)}
      onToggleDefault={() =>
        void attempt(async () => {
          await platformActions.toggleFlagDefault(flag.key)
          toast(`${flag.key} is now ${flag.defaultOn ? 'off' : 'on'} by default`)
        })
      }
      onSet={(id, value) => void setValue(id, value)}
      onRemove={(id) =>
        void attempt(async () => {
          await platformActions.setFlagValue(flag.key, id, 'def')
          toast(`${nameOf(id)?.name ?? 'Organisation'} follows the default`)
        })
      }
      onOpenTenant={(id) =>
        go(withSearch(platformPath(`organisations/${id}`), { tab: 'features' }))
      }
      page={page}
      pageSize={FLAGS_PER_PAGE}
      total={paged.total}
      onPage={onPage}
    />
  )
}
